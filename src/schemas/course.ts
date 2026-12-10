import { z } from "zod";
import { QuestionSchema } from "./question";

/** Thông tin khóa học + danh sách bài (content/<khóa>/course.json). */

export const LessonRefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id chỉ gồm chữ thường, số, dấu gạch"),
  order: z.int().min(0),
  kind: z.enum(["foundation", "unit", "strategy"]),
  title: z.string().min(1),
  titleNative: z.string().optional(), // tên tiếng Anh / tiếng Trung
  grammarFocus: z.array(z.string()).default([]),
  writing: z.string().optional(),
  skills: z.array(z.string()).default([]),
  status: z.enum(["planned", "draft", "ready"]).default("planned"),
});

export const CourseSchema = z.object({
  id: z.enum(["vstep-b2", "hsk4"]),
  slug: z.enum(["vstep", "hsk4"]),
  name: z.string().min(1),
  shortName: z.string().min(1),
  language: z.enum(["en", "zh"]),
  target: z.string().min(1),
  description: z.string().min(1),
  exams: z.array(z.string().min(1)).min(1), // id các file trong exams/
  lessons: z.array(LessonRefSchema).min(1),
});

export type Course = z.infer<typeof CourseSchema>;
export type LessonRef = z.infer<typeof LessonRefSchema>;

/** Ví dụ minh họa (có thể đọc to bằng giọng máy). */
export const ExampleSchema = z.object({
  text: z.string().min(1),
  translation: z.string().min(1),
  pinyin: z.string().optional(), // bắt buộc với câu tiếng Trung (kiểm tra ở validate)
  note: z.string().optional(),
});

/**
 * Điểm lý thuyết (theory.json của từng bài) — cấu trúc theo plan.md mục 7.3c:
 * công thức → cách dùng → ví dụ → phân biệt → lỗi người Việt hay mắc → dùng trong đề → mẫu câu ghi điểm
 * → câu kiểm tra nhanh (F05).
 * Văn bản hỗ trợ **in đậm** và _in nghiêng_.
 */
export const TheoryPointSchema = z.object({
  id: z.string().regex(/^(EN|ZH)-[A-Z0-9-]+$/, "ID dạng EN-GR-XXX / ZH-GR-XXX"),
  lessonId: z.string().min(1),
  kind: z.enum(["grammar", "vocabulary", "skill", "strategy", "pronunciation"]),
  group: z.string().optional(), // nhóm trong Sổ tay ngữ pháp
  title: z.string().min(1),
  anchor: z.string().regex(/^[a-z0-9-]+$/, "anchor chỉ gồm chữ thường, số, dấu gạch"),
  summary: z.string().min(1), // 1–2 câu, dùng cho trang tổng kết & sổ tay ngữ pháp
  source: z.string().optional(), // mục tương ứng trong English Grammar Profile / GF0025-2021
  intro: z.string().optional(),
  forms: z.array(z.object({ label: z.string().optional(), pattern: z.string().min(1) })).default([]),
  usage: z.array(z.string().min(1)).default([]),
  examples: z.array(ExampleSchema).default([]),
  contrasts: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).default([]),
  /** Bảng so sánh: cột đầu là tiêu chí, các cột sau là từng cấu trúc được so sánh. */
  tables: z
    .array(
      z
        .object({ title: z.string().min(1), columns: z.array(z.string()).min(2).max(5), rows: z.array(z.array(z.string())).min(1) })
        .refine((t) => t.rows.every((r) => r.length === t.columns.length), { message: "mỗi dòng phải đủ số cột", path: ["rows"] }),
    )
    .default([]),
  commonErrors: z
    .array(z.object({ wrong: z.string().min(1), right: z.string().min(1), explain: z.string().min(1) }))
    .default([]),
  examTip: z.string().optional(),
  scoringPhrases: z.array(z.string().min(1)).default([]),
  quiz: z.array(QuestionSchema).default([]),
});

export type TheoryPoint = z.infer<typeof TheoryPointSchema>;
export type Example = z.infer<typeof ExampleSchema>;

/** Từ vựng của bài. */
export const VocabItemSchema = z.object({
  id: z.string().min(1),
  word: z.string().min(1),
  pos: z.string().optional(), // từ loại: n, v, adj, adv, phr…
  ipa: z.string().optional(), // tiếng Anh
  pinyin: z.string().optional(), // tiếng Trung
  hanViet: z.string().optional(),
  meaning: z.string().min(1), // nghĩa tiếng Việt
  example: z.string().optional(),
  exampleTranslation: z.string().optional(),
  collocations: z.array(z.string()).default([]),
});

export type VocabItem = z.infer<typeof VocabItemSchema>;

/** Nhiệm vụ áp dụng thực tế (F09). GĐ 1: tự kiểm tra theo checklist + bài mẫu; GĐ 3: AI chấm. */
export const ApplyTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  mode: z.enum(["writing", "speaking"]),
  situation: z.string().min(1), // bối cảnh đời thường
  prompt: z.string().min(1), // đề (ngôn ngữ đích)
  register: z.enum(["formal", "informal"]).optional(),
  minWords: z.int().positive().optional(),
  minChars: z.int().positive().optional(),
  mustUse: z.array(z.string()).default([]), // cấu trúc/từ bắt buộc dùng
  checklist: z.array(z.string().min(1)).min(2),
  modelAnswer: z.string().min(1),
  modelNotes: z.string().optional(),
  theoryTags: z.array(z.string().min(1)).min(1),
});

export type ApplyTask = z.infer<typeof ApplyTaskSchema>;

/** Sơ đồ tư duy tổng hợp một bài: chủ đề → 3–6 nhánh → ý chính (có thể kèm ý con). */
export const MindmapSchema = z.object({
  center: z.string().min(1),
  branches: z
    .array(
      z.object({
        label: z.string().min(1),
        nodes: z.array(z.object({ text: z.string().min(1), children: z.array(z.string().min(1)).max(5).default([]) })).min(1).max(7),
      }),
    )
    .min(3)
    .max(6),
});

export type Mindmap = z.infer<typeof MindmapSchema>;

/** lesson.json — phần còn lại của bài (lý thuyết ở theory.json, bài tập ở exercises.json). */
export const LessonSchema = z.object({
  id: z.string().min(1),
  objectives: z.array(z.string().min(1)).min(1),
  mindmap: MindmapSchema.optional(),
  warmUp: z.string().optional(),
  vocab: z.array(VocabItemSchema).default([]),
  apply: z.array(ApplyTaskSchema).default([]),
  summary: z.object({
    keyPoints: z.array(z.string().min(1)).min(1),
    phrases: z.array(ExampleSchema).default([]),
  }),
});

export type Lesson = z.infer<typeof LessonSchema>;
