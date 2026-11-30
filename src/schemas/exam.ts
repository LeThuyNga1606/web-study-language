import { z } from "zod";
import { QuestionTypeSchema } from "./question";

/**
 * Cấu hình cấu trúc một kỳ thi (plan.md mục 4, 10.1).
 * Đề thi thay đổi (HSK 3.0) → chỉ sửa file JSON, không sửa code.
 */

export const ExamPartSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    type: QuestionTypeSchema,
    questions: z.int().positive(), // số câu (hoặc số nhiệm vụ với Viết/Nói)
    desc: z.string().min(1),
    audioPlays: z.int().min(1).max(3).optional(),
    minWords: z.int().positive().optional(),
    minChars: z.int().positive().optional(),
    prepSeconds: z.int().min(0).optional(),
    speakSeconds: z.int().positive().optional(),
    minutes: z.number().positive().optional(), // thời gian gợi ý cho riêng phần này
    weight: z.number().positive().optional(), // trọng số khi tính điểm kỹ năng (VSTEP Task 2 = 2)
  })
  .refine((p) => !(p.type === "listening_group") || p.audioPlays !== undefined, {
    message: "Phần nghe phải khai báo audioPlays",
    path: ["audioPlays"],
  });

export const ExamSectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1), // tên gốc: "Listening", "听力"
  nameVi: z.string().min(1),
  minutes: z.number().positive(),
  lockOnFinish: z.boolean().default(true), // hết giờ/nộp → không quay lại được
  allowBack: z.boolean().default(true), // được quay lại câu trước trong cùng phần
  parts: z.array(ExamPartSchema).min(1),
});

export const BandSchema = z.object({
  label: z.string().min(1),
  min: z.number(),
  max: z.number(),
});

export const ScoringSchema = z.object({
  method: z.enum(["vstep_average", "sum", "speaking_total"]),
  scale: z.number().positive(), // thang mỗi kỹ năng (VSTEP 10) hoặc tổng (HSK 300, HSKK 100)
  total: z.number().positive().optional(),
  pass: z.number().optional(),
  passVerified: z.boolean(),
  rounding: z.number().positive().optional(), // VSTEP làm tròn 0.5
  bands: z.array(BandSchema).default([]),
  note: z.string().optional(),
});

export const ExamFormatSchema = z
  .object({
    id: z.string().min(1),
    courseId: z.enum(["vstep-b2", "hsk4"]),
    name: z.string().min(1),
    kind: z.enum(["written", "speaking", "full"]),
    source: z.string().min(1),
    verified: z.boolean(),
    totalMinutes: z.number().positive(),
    prepMinutes: z.number().positive().optional(), // thời gian chuẩn bị trước khi bắt đầu (HSKK: 10 phút)
    notes: z.array(z.string()).default([]),
    sections: z.array(ExamSectionSchema).min(1),
    scoring: ScoringSchema,
    expectedQuestionCount: z.int().positive().optional(),
  })
  .refine(
    (e) =>
      e.expectedQuestionCount === undefined ||
      e.sections.flatMap((s) => s.parts).reduce((n, p) => n + p.questions, 0) ===
        e.expectedQuestionCount,
    { message: "Tổng số câu các phần không khớp expectedQuestionCount" },
  );

export type ExamFormat = z.infer<typeof ExamFormatSchema>;
export type ExamSection = z.infer<typeof ExamSectionSchema>;
export type ExamPart = z.infer<typeof ExamPartSchema>;
