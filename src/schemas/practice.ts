import { z } from "zod";

/**
 * Luyện thi theo dạng (F13).
 *
 * - Ngân hàng câu: content/<khóa>/question-bank/<examId>/<partId>.json — mảng câu hỏi (QuestionSchema),
 *   mỗi câu có examPart = "<examId>.<sectionId>.<partId>" (vd. "vstep.listening.L1").
 * - Hướng dẫn chiến thuật từng phần: content/<khóa>/practice/guides.json — mảng PartGuide.
 *   Mỗi hướng dẫn có `id` dạng ID lý thuyết (vd. "EN-SK-VSTEP-L1") để câu hỏi gắn tag và
 *   link "Xem lại" trỏ về trang chiến thuật của phần thi đó.
 */

export const PartGuideSchema = z.object({
  id: z.string().regex(/^(EN|ZH)-SK-[A-Z0-9-]+$/, "ID dạng EN-SK-XXX / ZH-SK-XXX"),
  examPart: z.string().regex(/^[a-z0-9-]+\.[a-z0-9-]+\.[A-Z0-9]+$/, "examPart dạng exam.section.PART"),
  title: z.string().min(1),
  summary: z.string().min(1), // 1–2 câu
  intro: z.string().min(1), // phần thi kiểm tra gì, trông như thế nào
  steps: z.array(z.string().min(1)).min(3), // quy trình làm bài từng bước
  traps: z.array(z.object({ trap: z.string().min(1), avoid: z.string().min(1) })).min(2), // bẫy thường gặp
  timing: z.string().min(1), // phân bổ thời gian
  tips: z.array(z.string().min(1)).default([]),
  phrases: z.array(z.string().min(1)).default([]), // mẫu câu (Viết/Nói)
  outline: z.array(z.object({ label: z.string().min(1), hint: z.string().min(1) })).default([]), // khung dàn ý (Viết)
});

export type PartGuide = z.infer<typeof PartGuideSchema>;
