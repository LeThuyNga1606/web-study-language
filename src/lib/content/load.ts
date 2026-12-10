import { readFile, readdir, access } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { COURSES, COURSE_SLUGS, type CourseSlug } from "../courses";
import {
  CourseSchema,
  LessonSchema,
  TheoryPointSchema,
  type Course,
  type Lesson,
  type LessonRef,
  type TheoryPoint,
  type VocabItem,
} from "../../schemas/course";
import { ExamFormatSchema, type ExamFormat } from "../../schemas/exam";
import { QuestionSchema, type Question } from "../../schemas/question";
import { PartGuideSchema, type PartGuide } from "../../schemas/practice";
import { MockDefSchema, type MockDef } from "../../schemas/mock";

/**
 * Đọc & kiểm tra nội dung trong /content.
 * File này KHÔNG dùng cache của Next để script (scripts/validate-content.ts) dùng chung được.
 * Trang web dùng bản có cache trong ./index.ts.
 */

export const CONTENT_ROOT = path.join(process.cwd(), "content");

const courseDir = (slug: CourseSlug) => path.join(CONTENT_ROOT, COURSES[slug].dir);
const lessonDir = (slug: CourseSlug, lessonId: string) => path.join(courseDir(slug), "lessons", lessonId);
const rel = (p: string) => path.relative(process.cwd(), p);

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
    throw new Error(`JSON lỗi cú pháp: ${rel(file)} — ${(e as Error).message}`);
  }
}

function formatZodError(file: string, error: z.ZodError) {
  return error.issues.map((i) => `${rel(file)} → ${i.path.join(".") || "(gốc)"}: ${i.message}`);
}

async function parseFile<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  const result = schema.safeParse(await readJson(file));
  if (!result.success) throw new Error(formatZodError(file, result.error).join("\n"));
  return result.data;
}

export async function loadCourse(slug: CourseSlug): Promise<Course> {
  return parseFile(path.join(courseDir(slug), "course.json"), CourseSchema);
}

export async function loadExam(slug: CourseSlug, examId: string): Promise<ExamFormat> {
  return parseFile(path.join(courseDir(slug), "exams", `${examId}.json`), ExamFormatSchema);
}

/** Bài đã có nội dung = có đủ 3 file. */
export async function hasLessonContent(slug: CourseSlug, lessonId: string) {
  const dir = lessonDir(slug, lessonId);
  const files = await Promise.all(
    ["lesson.json", "theory.json", "exercises.json"].map((f) => exists(path.join(dir, f))),
  );
  return files.every(Boolean);
}

export type LessonBundle = {
  ref: LessonRef;
  lesson: Lesson;
  theory: TheoryPoint[];
  exercises: Question[];
};

export async function loadLesson(slug: CourseSlug, lessonId: string): Promise<LessonBundle | null> {
  const course = await loadCourse(slug);
  const ref = course.lessons.find((l) => l.id === lessonId);
  if (!ref || !(await hasLessonContent(slug, lessonId))) return null;
  const dir = lessonDir(slug, lessonId);
  const [lesson, theory, exercises] = await Promise.all([
    parseFile(path.join(dir, "lesson.json"), LessonSchema),
    parseFile(path.join(dir, "theory.json"), z.array(TheoryPointSchema)),
    parseFile(path.join(dir, "exercises.json"), z.array(QuestionSchema)),
  ]);
  return { ref, lesson, theory, exercises };
}

export type TheoryIndexEntry = Pick<TheoryPoint, "id" | "lessonId" | "anchor" | "title" | "summary" | "kind"> & {
  /** Link riêng (vd. trang chiến thuật luyện thi); không có → /<khóa>/learn/<lessonId>#<anchor> */
  href?: string;
};

/** Bảng tra ID lý thuyết → vị trí (để link "Xem lại lý thuyết" trỏ đúng chỗ). */
export async function loadTheoryIndex(slug: CourseSlug): Promise<Record<string, TheoryIndexEntry>> {
  const course = await loadCourse(slug);
  const index: Record<string, TheoryIndexEntry> = {};
  for (const l of course.lessons) {
    const file = path.join(lessonDir(slug, l.id), "theory.json");
    if (!(await exists(file))) continue;
    for (const t of await parseFile(file, z.array(TheoryPointSchema)))
      index[t.id] = { id: t.id, lessonId: t.lessonId, anchor: t.anchor, title: t.title, summary: t.summary, kind: t.kind };
  }
  // Hướng dẫn chiến thuật luyện thi cũng là "lý thuyết" — link tới trang luyện của phần thi
  for (const g of await loadGuides(slug))
    index[g.id] = { id: g.id, lessonId: "", anchor: "chien-thuat", title: g.title, summary: g.summary, kind: "strategy", href: `/practice/${g.examPart}#chien-thuat` };
  return index;
}

/* ------------------------------ Thi thử (F16, F15) & đầu vào (F03) ------------------------------ */

export type MockPart = { id: string; name: string; examPart: string; type: string; questions: Question[] };
export type MockSection = {
  id: string;
  name: string;
  nameVi: string;
  minutes: number;
  lockOnFinish: boolean;
  allowBack: boolean;
  parts: MockPart[];
};
export type MockBundle = {
  def: MockDef;
  exam: ExamFormat;
  sections: MockSection[];
  /** Bài kiểm tra đầu vào: id câu → bài học chứa câu đó (để gợi ý bài có thể bỏ qua) */
  lessonOf?: Record<string, string>;
};

export async function loadMockDefs(slug: CourseSlug): Promise<MockDef[]> {
  const file = path.join(courseDir(slug), "mock-tests", "mocks.json");
  return (await exists(file)) ? parseFile(file, z.array(MockDefSchema)) : [];
}

/** Một mục trong ngân hàng tính là mấy câu trên đề: nhóm → số câu con; bài chọn câu điền chỗ trống → số chỗ trống. */
export function questionCount(q: object): number {
  if ("questions" in q) return (q.questions as unknown[]).length;
  if ("type" in q && q.type === "passage_sentence_fill" && "answers" in q) return (q.answers as unknown[]).length;
  return 1;
}

/**
 * Chia ngân hàng Nghe/Đọc của một phần thành các BỘ đủ `size` câu (câu con tính riêng), theo thứ tự trong file,
 * rồi lấy bộ thứ `index` (vòng lại nếu vượt). Bộ cuối chưa đủ câu bị bỏ; nếu không đủ nổi 1 bộ thì dùng tất cả.
 */
export function pickSet<T extends object>(items: T[], size: number, index: number): T[] {
  const sets: T[][] = [];
  let current: T[] = [];
  let n = 0;
  for (const q of items) {
    current.push(q);
    n += questionCount(q);
    if (n >= size) {
      sets.push(current);
      current = [];
      n = 0;
    }
  }
  return sets.length ? sets[index % sets.length] : items;
}

/** Ghép một đề thi thử từ ngân hàng câu theo cấu hình đề. Phần chưa có câu → bỏ khỏi đề. */
export async function loadMock(slug: CourseSlug, mockId: string): Promise<MockBundle | null> {
  const def = (await loadMockDefs(slug)).find((m) => m.id === mockId);
  if (!def) return null;
  const exam = await loadExam(slug, def.examId);
  const sections: MockSection[] = [];
  for (const s of exam.sections) {
    const parts: MockPart[] = [];
    for (const p of s.parts) {
      const examPart = `${def.examId}.${s.id}.${p.id}`;
      let qs = await loadBank(slug, examPart);
      if (!qs.length) continue;
      // phần 1 bài (Viết/Nói VSTEP) → pickSet(…, 1, k) = đề thứ k
      qs = pickSet(qs, p.questions, def.pick[p.id] ?? 0);
      parts.push({ id: p.id, name: p.name, examPart, type: p.type, questions: qs });
    }
    if (parts.length)
      sections.push({ id: s.id, name: s.name, nameVi: s.nameVi, minutes: s.minutes, lockOnFinish: s.lockOnFinish, allowBack: s.allowBack, parts });
  }
  return sections.length ? { def, exam, sections } : null;
}

/** Số câu ngữ pháp/từ vựng mỗi bài trong kiểm tra đầu vào — báo cáo cần ≥3 câu mới kết luận "đã vững". */
export const PLACEMENT_PER_LESSON = 3;

/** Bài kiểm tra đầu vào (~35 phút): ngữ pháp & từ vựng từ các bài đã có + 1 bài đọc + vài đoạn nghe. */
export async function loadPlacement(slug: CourseSlug): Promise<MockBundle | null> {
  const course = await loadCourse(slug);
  const defs = await loadMockDefs(slug);
  const examId = defs[0]?.examId ?? course.exams[0];
  const exam = await loadExam(slug, examId);
  const sections: MockSection[] = [];

  // 1. Ngữ pháp & từ vựng: 3 câu đơn dễ–vừa mỗi bài chính (không lấy bài chiến thuật / ôn tập)
  const gv: Question[] = [];
  const lessonOf: Record<string, string> = {};
  for (const l of course.lessons.toSorted((a, b) => a.order - b.order)) {
    if (l.kind === "strategy" || l.id.endsWith("-review")) continue;
    const b = await loadLesson(slug, l.id);
    if (!b) continue;
    const picked = b.exercises
      .filter(
        (q) =>
          (q.type === "single_choice" || q.type === "fill_blank" || q.type === "word_bank_fill") &&
          q.difficulty <= 3 &&
          (q.skill === "grammar" || q.skill === "vocabulary"),
      )
      .slice(0, PLACEMENT_PER_LESSON);
    for (const q of picked) lessonOf[q.id] = l.id;
    gv.push(...picked);
  }
  if (gv.length)
    sections.push({
      id: "grammar",
      name: "Grammar & Vocabulary",
      nameVi: "Ngữ pháp & từ vựng",
      minutes: 25,
      lockOnFinish: false,
      allowBack: true,
      parts: [{ id: "GV", name: "Ngữ pháp & từ vựng", examPart: `${examId}.placement.GV`, type: "mixed", questions: gv }],
    });

  // 2. Đọc: bài đọc đầu tiên của đề
  const reading = exam.sections.find((s) => s.id === "reading");
  const rp = reading?.parts[0];
  const r1 = rp ? await loadBank(slug, `${examId}.reading.${rp.id}`) : [];
  if (rp && r1.length)
    sections.push({
      id: "reading",
      name: "Reading",
      nameVi: "Đọc",
      minutes: 10,
      lockOnFinish: false,
      allowBack: true,
      parts: [{ id: rp.id, name: rp.name, examPart: `${examId}.reading.${rp.id}`, type: "reading_passage", questions: r1.slice(0, 1) }],
    });

  // 3. Nghe: 4 thông báo ngắn + 1 hội thoại
  const listening = exam.sections.find((s) => s.id === "listening");
  if (listening) {
    const [p1, p2] = listening.parts;
    const l1 = p1 ? await loadBank(slug, `${examId}.listening.${p1.id}`) : [];
    const l2 = p2 ? await loadBank(slug, `${examId}.listening.${p2.id}`) : [];
    const parts: MockPart[] = [];
    if (l1.length) parts.push({ id: p1.id, name: p1.name, examPart: `${examId}.listening.${p1.id}`, type: "listening_group", questions: l1.slice(0, 4) });
    if (l2.length) parts.push({ id: p2.id, name: p2.name, examPart: `${examId}.listening.${p2.id}`, type: "listening_group", questions: l2.slice(0, 1) });
    if (parts.length) sections.push({ id: "listening", name: "Listening", nameVi: "Nghe", minutes: 8, lockOnFinish: true, allowBack: false, parts });
  }
  if (!sections.length) return null;
  return { def: { id: "placement", name: "Kiểm tra đầu vào", description: "Bài test ngắn để biết trình độ hiện tại.", examId, pick: {} }, exam, sections, lessonOf };
}

/* ------------------------------ Luyện thi (F13) ------------------------------ */

const practiceDir = (slug: CourseSlug) => path.join(courseDir(slug), "practice");
const bankDir = (slug: CourseSlug, examId: string) => path.join(courseDir(slug), "question-bank", examId);

/** Hướng dẫn chiến thuật: mọi file practice/*.json (vd. guides-listening.json, guides-reading.json…). */
export async function loadGuides(slug: CourseSlug): Promise<PartGuide[]> {
  const dir = practiceDir(slug);
  if (!(await exists(dir))) return [];
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
  return (await Promise.all(files.map((f) => parseFile(path.join(dir, f), z.array(PartGuideSchema))))).flat();
}

/** Câu hỏi luyện của một phần thi ("vstep.listening.L1") — rỗng nếu chưa có. */
export async function loadBank(slug: CourseSlug, examPart: string): Promise<Question[]> {
  const [examId, , partId] = examPart.split(".");
  const file = path.join(bankDir(slug, examId), `${partId}.json`);
  return (await exists(file)) ? parseFile(file, z.array(QuestionSchema)) : [];
}

export type PracticePart = {
  examPart: string;
  examId: string;
  examName: string;
  sectionId: string;
  sectionName: string;
  part: import("../../schemas/exam").ExamPart;
  sectionMinutes: number;
  count: number; // số câu đã có trong ngân hàng (câu con tính riêng)
  guide?: PartGuide;
};

/** Mọi phần thi của khóa + số câu luyện hiện có. */
export async function loadPracticeParts(slug: CourseSlug): Promise<PracticePart[]> {
  const course = await loadCourse(slug);
  const guides = await loadGuides(slug);
  const out: PracticePart[] = [];
  for (const examId of course.exams) {
    const exam = await loadExam(slug, examId);
    for (const s of exam.sections)
      for (const p of s.parts) {
        const examPart = `${examId}.${s.id}.${p.id}`;
        const qs = await loadBank(slug, examPart);
        out.push({
          examPart,
          examId,
          examName: exam.name,
          sectionId: s.id,
          sectionName: s.nameVi,
          part: p,
          sectionMinutes: s.minutes,
          count: qs.reduce((n, q) => n + questionCount(q), 0),
          guide: guides.find((g) => g.examPart === examPart),
        });
      }
  }
  return out;
}

/** Danh sách id bài đã có nội dung. */
export async function loadAvailableLessons(slug: CourseSlug): Promise<string[]> {
  const course = await loadCourse(slug);
  const flags = await Promise.all(course.lessons.map((l) => hasLessonContent(slug, l.id)));
  return course.lessons.filter((_, i) => flags[i]).map((l) => l.id);
}

export type BankQuestion = Question & { lessonId: string; source: "exercise" | "quiz" };
export type BankVocab = VocabItem & { lessonId: string; lessonTitle: string };
export type BankTheory = Pick<TheoryPoint, "id" | "lessonId" | "kind" | "group" | "title" | "anchor" | "summary" | "source"> & {
  lessonTitle: string;
  questionCount: number;
};

export type BankSentence = { id: string; text: string; translation: string; pinyin?: string; lessonId: string; lessonTitle: string };

export type CourseBank = {
  questions: BankQuestion[];
  /** Câu mẫu để luyện nói theo (shadowing): ví dụ lý thuyết, mẫu câu tổng kết, ví dụ từ vựng */
  sentences: BankSentence[];
  vocab: BankVocab[];
  theory: BankTheory[];
  /** id câu con (trong bài đọc) → id câu cha */
  parentOf: Record<string, string>;
};

/** Gom nội dung toàn khóa (các bài đã có nội dung) — dùng cho ôn tập, sổ lỗi sai, sổ tay ngữ pháp, từ vựng. */
export async function loadCourseBank(slug: CourseSlug): Promise<CourseBank> {
  const course = await loadCourse(slug);
  const bank: CourseBank = { questions: [], sentences: [], vocab: [], theory: [], parentOf: {} };
  const ordered = course.lessons.toSorted((a, b) => a.order - b.order);
  for (const ref of ordered) {
    const b = await loadLesson(slug, ref.id);
    if (!b) continue;
    const qs: BankQuestion[] = [
      ...b.exercises.map((q) => ({ ...q, lessonId: ref.id, source: "exercise" as const })),
      ...b.theory.flatMap((t) => t.quiz.map((q) => ({ ...q, lessonId: ref.id, source: "quiz" as const }))),
    ];
    bank.questions.push(...qs);
    for (const q of qs) if ("questions" in q) for (const s of q.questions) bank.parentOf[s.id] = q.id;
    bank.vocab.push(...b.lesson.vocab.map((v) => ({ ...v, lessonId: ref.id, lessonTitle: ref.title })));
    const seen = new Set<string>();
    const addSentence = (id: string, text: string, translation: string, pinyin?: string) => {
      const plain = text.replace(/\*\*|(?<![\p{L}])_|_(?![\p{L}])/gu, "").trim();
      if (!plain || seen.has(plain) || plain.includes("___") || plain.length > 220) return;
      seen.add(plain);
      bank.sentences.push({ id, text: plain, translation, pinyin, lessonId: ref.id, lessonTitle: ref.title });
    };
    b.lesson.summary.phrases.forEach((p, i) => addSentence(`${ref.id}:ph:${i}`, p.text, p.translation, p.pinyin));
    b.theory.forEach((t) => t.examples.forEach((e, i) => addSentence(`${ref.id}:ex:${t.id}:${i}`, e.text, e.translation, e.pinyin)));
    b.lesson.vocab.forEach((v) => v.example && addSentence(`${ref.id}:vo:${v.id}`, v.example, v.exampleTranslation ?? v.meaning));
    for (const t of b.theory)
      bank.theory.push({
        id: t.id,
        lessonId: t.lessonId,
        kind: t.kind,
        group: t.group,
        title: t.title,
        anchor: t.anchor,
        summary: t.summary,
        source: t.source,
        lessonTitle: ref.title,
        questionCount: qs.filter((q) => questionTags(q).includes(t.id)).length,
      });
  }
  return bank;
}

/** Lấy mọi tag lý thuyết và id của một câu (kể cả câu con trong bài đọc/bài nghe). */
export function questionTags(q: Question): string[] {
  return [
    ...("theoryTags" in q ? q.theoryTags : []),
    ...("questions" in q ? q.questions.flatMap((s) => s.theoryTags) : []),
  ];
}
function questionIds(q: Question): string[] {
  return [q.id, ...("questions" in q ? q.questions.map((s) => s.id) : [])];
}

const hasHan = (s: string) => /\p{Script=Han}/u.test(s);

/** Kiểm tra toàn bộ nội dung — trả về danh sách lỗi (rỗng = hợp lệ). */
export async function validateAllContent(): Promise<{ errors: string[]; checked: string[] }> {
  const errors: string[] = [];
  const checked: string[] = [];

  async function tryParse<T>(file: string, schema: z.ZodType<T>): Promise<T | null> {
    checked.push(rel(file));
    try {
      const result = schema.safeParse(await readJson(file));
      if (result.success) return result.data;
      errors.push(...formatZodError(file, result.error));
    } catch (e) {
      errors.push((e as Error).message);
    }
    return null;
  }

  for (const slug of COURSE_SLUGS) {
    const dir = courseDir(slug);

    // 1. course.json
    const course = await tryParse(path.join(dir, "course.json"), CourseSchema);
    if (!course) continue;
    if (course.id !== COURSES[slug].id || course.slug !== slug)
      errors.push(`${slug}: course.json có id/slug không khớp với src/lib/courses.ts`);
    const ids = course.lessons.map((l) => l.id);
    const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupIds.length) errors.push(`${slug}: trùng id bài: ${[...new Set(dupIds)].join(", ")}`);
    if (new Set(course.lessons.map((l) => l.order)).size !== ids.length)
      errors.push(`${slug}: trùng số thứ tự (order) bài học`);

    // 2. Cấu hình đề thi
    for (const examId of course.exams) {
      const file = path.join(dir, "exams", `${examId}.json`);
      if (!(await exists(file))) {
        errors.push(`${slug}: thiếu file đề ${rel(file)}`);
        continue;
      }
      const exam = await tryParse(file, ExamFormatSchema);
      if (exam && exam.courseId !== course.id)
        errors.push(`${examId}: courseId "${exam.courseId}" không khớp khóa "${course.id}"`);
    }

    // 3. Bài học
    const theoryIds = new Set<string>();
    const tagUses: { owner: string; tag: string }[] = [];
    const allQuestionIds = new Map<string, string>();
    const registerQuestion = (q: Question, where: string) => {
      for (const id of questionIds(q)) {
        if (allQuestionIds.has(id)) errors.push(`${slug}: trùng id câu hỏi "${id}" (${where} và ${allQuestionIds.get(id)})`);
        allQuestionIds.set(id, where);
      }
      for (const tag of questionTags(q)) tagUses.push({ owner: q.id, tag });
    };

    const lessonsRoot = path.join(dir, "lessons");
    const dirs = (await exists(lessonsRoot)) ? await readdir(lessonsRoot) : [];
    for (const d of dirs) if (!ids.includes(d)) errors.push(`${slug}: thư mục lessons/${d} không có trong course.json`);

    for (const ref of course.lessons) {
      const ld = lessonDir(slug, ref.id);
      const complete = await hasLessonContent(slug, ref.id);
      if (ref.status !== "planned" && !complete)
        errors.push(`${slug}/${ref.id}: status "${ref.status}" nhưng thiếu lesson.json / theory.json / exercises.json`);
      if (!dirs.includes(ref.id)) continue;

      const theory = (await exists(path.join(ld, "theory.json")))
        ? await tryParse(path.join(ld, "theory.json"), z.array(TheoryPointSchema))
        : null;
      for (const t of theory ?? []) {
        if (theoryIds.has(t.id)) errors.push(`${slug}: trùng ID lý thuyết ${t.id}`);
        theoryIds.add(t.id);
        if (t.lessonId !== ref.id) errors.push(`${t.id}: lessonId "${t.lessonId}" phải là "${ref.id}"`);
        if (course.language === "zh")
          for (const ex of t.examples)
            if (hasHan(ex.text) && !ex.pinyin) errors.push(`${t.id}: ví dụ "${ex.text}" thiếu pinyin`);
        for (const q of t.quiz) registerQuestion(q, `${ref.id}/theory.json`);
      }
      const anchors = (theory ?? []).map((t) => t.anchor);
      if (new Set(anchors).size !== anchors.length) errors.push(`${slug}/${ref.id}: trùng anchor trong theory.json`);

      if (await exists(path.join(ld, "lesson.json"))) {
        const lesson = await tryParse(path.join(ld, "lesson.json"), LessonSchema);
        if (lesson) {
          if (lesson.id !== ref.id) errors.push(`${ref.id}/lesson.json: id "${lesson.id}" không khớp`);
          for (const a of lesson.apply) for (const tag of a.theoryTags) tagUses.push({ owner: a.id, tag });
          if (course.language === "zh")
            for (const v of lesson.vocab) if (!v.pinyin) errors.push(`${ref.id}: từ "${v.word}" thiếu pinyin`);
        }
      }

      if (await exists(path.join(ld, "exercises.json"))) {
        const qs = await tryParse(path.join(ld, "exercises.json"), z.array(QuestionSchema));
        for (const q of qs ?? []) registerQuestion(q, `${ref.id}/exercises.json`);
      }
    }

    // 3b. Hướng dẫn chiến thuật & ngân hàng câu luyện thi
    const examParts = new Map<string, string>(); // examPart → type
    for (const examId of course.exams) {
      const file = path.join(dir, "exams", `${examId}.json`);
      if (!(await exists(file))) continue;
      const exam = ExamFormatSchema.safeParse(await readJson(file).catch(() => null));
      if (exam.success) for (const s of exam.data.sections) for (const p of s.parts) examParts.set(`${examId}.${s.id}.${p.id}`, p.type);
    }
    const guideFiles = (await exists(practiceDir(slug)))
      ? (await readdir(practiceDir(slug))).filter((f) => f.endsWith(".json")).map((f) => path.join(practiceDir(slug), f))
      : [];
    for (const guidesFile of guideFiles) {
      const guides = await tryParse(guidesFile, z.array(PartGuideSchema));
      for (const g of guides ?? []) {
        if (!examParts.has(g.examPart)) errors.push(`${g.id}: examPart "${g.examPart}" không có trong cấu hình đề`);
        if (theoryIds.has(g.id)) errors.push(`${slug}: trùng ID lý thuyết ${g.id}`);
        theoryIds.add(g.id);
      }
    }
    const bankRoot = path.join(dir, "question-bank");
    if (await exists(bankRoot)) {
      for (const examId of await readdir(bankRoot)) {
        if (!course.exams.includes(examId)) errors.push(`${slug}: question-bank/${examId} không phải đề của khóa`);
        for (const f of await readdir(path.join(bankRoot, examId))) {
          const file = path.join(bankRoot, examId, f);
          const partId = f.replace(/\.json$/, "");
          const examPart = [...examParts.keys()].find((k) => k.startsWith(`${examId}.`) && k.endsWith(`.${partId}`));
          if (!examPart) {
            errors.push(`${rel(file)}: không có phần thi "${partId}" trong đề ${examId}`);
            continue;
          }
          const qs = await tryParse(file, z.array(QuestionSchema));
          for (const q of qs ?? []) {
            registerQuestion(q, rel(file));
            if (q.examPart !== examPart) errors.push(`${q.id}: examPart phải là "${examPart}"`);
            const want = examParts.get(examPart);
            if (want && q.type !== want) errors.push(`${q.id}: phần ${examPart} cần dạng "${want}", đang là "${q.type}"`);
            const needsImage = q.type === "picture_talk" || q.type === "sentence_with_word" ? q.image : undefined;
            if (needsImage && !(await exists(path.join(process.cwd(), "public", needsImage)))) errors.push(`${q.id}: chưa có tranh public/${needsImage}`);
            if (q.type === "repeat_after" && !(await exists(path.join(process.cwd(), "public", q.audio))))
              errors.push(`${q.id}: chưa có file public/${q.audio} — chạy: python scripts/generate_audio.py`);
            if (q.type === "listening_group") {
              if (!/^audio\/[a-z0-9/_-]+\.mp3$/.test(q.audio)) errors.push(`${q.id}: audio phải dạng "audio/<khóa>/<id>.mp3"`);
              else if (!(await exists(path.join(process.cwd(), "public", q.audio))))
                errors.push(`${q.id}: chưa có file public/${q.audio} — chạy: python scripts/generate_audio.py`);
              if (!q.transcript.split("\n").every((l) => /^[A-Z]: \S/.test(l.trim()) || !l.trim()))
                errors.push(`${q.id}: transcript mỗi dòng phải bắt đầu bằng "M: " / "W: " / "N: "…`);
            }
          }
        }
      }
    }

    // 3c. Đề thi thử
    const mocksFile = path.join(dir, "mock-tests", "mocks.json");
    if (await exists(mocksFile)) {
      const mocks = await tryParse(mocksFile, z.array(MockDefSchema));
      for (const m of mocks ?? []) {
        if (!course.exams.includes(m.examId)) errors.push(`${m.id}: examId "${m.examId}" không có trong khóa`);
        for (const k of Object.keys(m.pick))
          if (![...examParts.keys()].some((p) => p.endsWith(`.${k}`))) errors.push(`${m.id}: pick "${k}" không phải phần thi của đề`);
      }
    }

    // 4. Tag lý thuyết phải tồn tại
    for (const { owner, tag } of tagUses)
      if (!theoryIds.has(tag)) errors.push(`${owner}: tag lý thuyết "${tag}" không tồn tại trong theory.json`);
  }

  // 5. Định dạng: không còn ký hiệu ** lẻ (sẽ hiện nguyên trên màn hình)
  const lessonFiles: string[] = [];
  for (const slug of COURSE_SLUGS) {
    const root = path.join(courseDir(slug), "lessons");
    if (!(await exists(root))) continue;
    for (const d of await readdir(root))
      for (const f of ["lesson.json", "theory.json", "exercises.json"])
        if (await exists(path.join(root, d, f))) lessonFiles.push(path.join(root, d, f));
  }
  for (const slug of COURSE_SLUGS) {
    const pr = practiceDir(slug);
    if (await exists(pr)) for (const f of await readdir(pr)) if (f.endsWith(".json")) lessonFiles.push(path.join(pr, f));
    const br = path.join(courseDir(slug), "question-bank");
    if (await exists(br))
      for (const e of await readdir(br)) for (const f of await readdir(path.join(br, e))) lessonFiles.push(path.join(br, e, f));
  }
  for (const file of lessonFiles) {
    const walk = (v: unknown, where: string) => {
      if (typeof v === "string") {
        const rest = v.replace(/\*\*(.+?)\*\*/g, "");
        if (rest.includes("**")) errors.push(`${rel(file)} → ${where}: ký hiệu ** chưa đóng: "${v.slice(0, 60)}…"`);
      } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`));
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where ? `${where}.${k}` : k);
    };
    try {
      walk(await readJson(file), "");
    } catch {
      /* lỗi cú pháp đã báo ở trên */
    }
  }

  return { errors, checked };
}

export type OfflinePack = { pages: string[]; audio: string[] };

/** Mọi trang + file audio của một khóa — để nút "Tải gói offline" lưu sẵn vào máy. */
export async function loadOfflinePack(slug: CourseSlug): Promise<OfflinePack> {
  const [course, available, parts, mocks] = await Promise.all([loadCourse(slug), loadAvailableLessons(slug), loadPracticeParts(slug), loadMockDefs(slug)]);
  const base = `/${slug}`;
  const pages = [
    base,
    `${base}/plan`,
    `${base}/learn`,
    `${base}/review`,
    `${base}/practice`,
    `${base}/speaking`,
    `${base}/mock`,
    `${base}/mock/placement`,
    `${base}/grammar`,
    `${base}/vocab`,
    `${base}/pronunciation`,
    `${base}/mistakes`,
    `${base}/settings`,
    `${base}/menu`,
    ...course.lessons.filter((l) => available.includes(l.id)).flatMap((l) => [`${base}/learn/${l.id}`, `${base}/learn/${l.id}/exercises`, `${base}/learn/${l.id}/apply`, `${base}/learn/${l.id}/summary`]),
    ...parts.map((p) => `${base}/practice/${p.examPart}`),
    ...mocks.map((m) => `${base}/mock/${m.id}`),
  ];
  const audioDir = path.join(process.cwd(), "public", "audio", slug);
  const audio = (await exists(audioDir)) ? (await readdir(audioDir)).filter((f) => f.endsWith(".mp3")).sort().map((f) => `/audio/${slug}/${f}`) : [];
  return { pages: [...new Set(pages)], audio };
}
