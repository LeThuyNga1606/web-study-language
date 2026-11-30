import { z } from "zod";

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

/** Điểm lý thuyết (theory.json của từng bài). */
export const TheoryPointSchema = z.object({
  id: z.string().regex(/^(EN|ZH)-[A-Z0-9-]+$/, "ID dạng EN-GR-XXX / ZH-GR-XXX"),
  lessonId: z.string().min(1),
  kind: z.enum(["grammar", "vocabulary", "skill", "strategy", "pronunciation"]),
  group: z.string().optional(), // nhóm trong Sổ tay ngữ pháp
  title: z.string().min(1),
  anchor: z.string().min(1),
  summary: z.string().min(1),
  source: z.string().optional(), // mục tương ứng trong English Grammar Profile / GF0025-2021
});

export type TheoryPoint = z.infer<typeof TheoryPointSchema>;
