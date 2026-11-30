import { readFile, readdir, access } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { COURSES, COURSE_SLUGS, type CourseSlug } from "../courses";
import { CourseSchema, TheoryPointSchema, type Course } from "../../schemas/course";
import { ExamFormatSchema, type ExamFormat } from "../../schemas/exam";
import { QuestionSchema } from "../../schemas/question";

/**
 * Đọc & kiểm tra nội dung trong /content.
 * File này KHÔNG dùng cache của Next để script (scripts/validate-content.ts) dùng chung được.
 * Trang web dùng bản có cache trong ./index.ts.
 */

export const CONTENT_ROOT = path.join(process.cwd(), "content");

const courseDir = (slug: CourseSlug) => path.join(CONTENT_ROOT, COURSES[slug].dir);

async function exists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function readJson(file: string): Promise<unknown> {
  const raw = await readFile(file, "utf8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`JSON lỗi cú pháp: ${path.relative(process.cwd(), file)} — ${(e as Error).message}`);
  }
}

function formatZodError(file: string, error: z.ZodError) {
  const rel = path.relative(process.cwd(), file);
  return error.issues.map((i) => `${rel} → ${i.path.join(".") || "(gốc)"}: ${i.message}`);
}

export async function loadCourse(slug: CourseSlug): Promise<Course> {
  const file = path.join(courseDir(slug), "course.json");
  const result = CourseSchema.safeParse(await readJson(file));
  if (!result.success) throw new Error(formatZodError(file, result.error).join("\n"));
  return result.data;
}

export async function loadExam(slug: CourseSlug, examId: string): Promise<ExamFormat> {
  const file = path.join(courseDir(slug), "exams", `${examId}.json`);
  const result = ExamFormatSchema.safeParse(await readJson(file));
  if (!result.success) throw new Error(formatZodError(file, result.error).join("\n"));
  return result.data;
}

/** Kiểm tra toàn bộ nội dung — trả về danh sách lỗi (rỗng = hợp lệ). */
export async function validateAllContent(): Promise<{ errors: string[]; checked: string[] }> {
  const errors: string[] = [];
  const checked: string[] = [];

  for (const slug of COURSE_SLUGS) {
    const dir = courseDir(slug);
    const courseFile = path.join(dir, "course.json");

    // 1. course.json
    checked.push(path.relative(process.cwd(), courseFile));
    let rawCourse: unknown;
    try {
      rawCourse = await readJson(courseFile);
    } catch (e) {
      errors.push(`${slug}: ${(e as Error).message}`);
      continue;
    }
    const parsed = CourseSchema.safeParse(rawCourse);
    if (!parsed.success) {
      errors.push(...formatZodError(courseFile, parsed.error));
      continue;
    }
    const course = parsed.data;

    if (course.id !== COURSES[slug].id || course.slug !== slug) {
      errors.push(`${slug}: course.json có id/slug không khớp với src/lib/courses.ts`);
    }
    const ids = course.lessons.map((l) => l.id);
    const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupIds.length) errors.push(`${slug}: trùng id bài: ${[...new Set(dupIds)].join(", ")}`);
    const orders = course.lessons.map((l) => l.order);
    if (new Set(orders).size !== orders.length) errors.push(`${slug}: trùng số thứ tự (order) bài học`);

    // 2. Cấu hình đề thi
    for (const examId of course.exams) {
      const file = path.join(dir, "exams", `${examId}.json`);
      checked.push(path.relative(process.cwd(), file));
      if (!(await exists(file))) {
        errors.push(`${slug}: thiếu file đề ${path.relative(process.cwd(), file)}`);
        continue;
      }
      const exam = ExamFormatSchema.safeParse(await readJson(file));
      if (!exam.success) errors.push(...formatZodError(file, exam.error));
      else if (exam.data.courseId !== course.id)
        errors.push(`${examId}: courseId "${exam.data.courseId}" không khớp khóa "${course.id}"`);
    }

    // 3. Bài học: theory.json + exercises.json (nếu đã soạn)
    const theoryIds = new Set<string>();
    const exerciseFiles: string[] = [];
    const unitsDir = path.join(dir, "lessons");
    if (await exists(unitsDir)) {
      for (const lessonId of await readdir(unitsDir)) {
        if (!ids.includes(lessonId)) errors.push(`${slug}: thư mục lessons/${lessonId} không có trong course.json`);
        const theoryFile = path.join(unitsDir, lessonId, "theory.json");
        if (await exists(theoryFile)) {
          checked.push(path.relative(process.cwd(), theoryFile));
          const theory = z.array(TheoryPointSchema).safeParse(await readJson(theoryFile));
          if (!theory.success) errors.push(...formatZodError(theoryFile, theory.error));
          else
            for (const t of theory.data) {
              if (theoryIds.has(t.id)) errors.push(`${slug}: trùng ID lý thuyết ${t.id}`);
              theoryIds.add(t.id);
            }
        }
        const exFile = path.join(unitsDir, lessonId, "exercises.json");
        if (await exists(exFile)) exerciseFiles.push(exFile);
      }
    }

    // 4. Câu hỏi: đúng schema + tag lý thuyết phải tồn tại
    for (const exFile of exerciseFiles) {
      checked.push(path.relative(process.cwd(), exFile));
      const qs = z.array(QuestionSchema).safeParse(await readJson(exFile));
      if (!qs.success) {
        errors.push(...formatZodError(exFile, qs.error));
        continue;
      }
      for (const q of qs.data) {
        const tags = [
          ...("theoryTags" in q ? q.theoryTags : []),
          ...("questions" in q ? q.questions.flatMap((s) => s.theoryTags) : []),
        ];
        for (const tag of tags)
          if (!theoryIds.has(tag)) errors.push(`${q.id}: tag lý thuyết "${tag}" không tồn tại trong theory.json`);
      }
    }
  }

  return { errors, checked };
}
