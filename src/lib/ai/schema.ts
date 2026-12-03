import { z } from "zod";

/**
 * Hợp đồng dữ liệu chấm bài Viết bằng AI (plan.md 7.4, 11.2) — dùng chung client & server,
 * chung cho mọi nhà cung cấp AI (Gemini / Claude).
 * Lưu ý: schema gửi cho AI (`WritingFeedbackOutputSchema`) không có ràng buộc min/max để tương thích
 * structured output; khoảng điểm được kẹp lại sau khi nhận (`normalizeFeedback`).
 */

export const CRITERIA_KEYS = ["task", "organization", "vocabulary", "grammar"] as const;

export const WritingFeedbackOutputSchema = z.object({
  // Thứ tự có chủ đích: soi lỗi → ý bắt buộc → điểm mạnh → RỒI mới cho điểm (giảm chấm dễ dãi)
  errors: z.array(
    z.object({
      quote: z.string(),
      type: z.enum(["grammar", "vocabulary", "spelling", "punctuation", "register", "coherence"]),
      fix: z.string(),
      explain: z.string(),
      theoryTag: z.string().nullable(),
    }),
  ),
  requiredPoints: z.array(
    z.object({
      point: z.string(),
      status: z.enum(["covered", "partial", "missing"]),
      comment: z.string(),
    }),
  ),
  strengths: z.array(z.string()),
  criteria: z.array(
    z.object({
      key: z.enum(CRITERIA_KEYS),
      score: z.number(),
      comment: z.string(),
    }),
  ),
  overall: z.number(),
  improvedVersion: z.string(),
  nextSteps: z.array(z.string()),
});

export type WritingFeedbackOutput = z.infer<typeof WritingFeedbackOutputSchema>;

/** Kết quả lưu & hiển thị = kết quả AI + thông tin nguồn chấm. */
export type WritingFeedback = WritingFeedbackOutput & {
  provider: "gemini" | "claude";
  model: string;
  gradedAt: string;
  wordCount: number;
};

export const GradeWritingRequestSchema = z.object({
  course: z.enum(["vstep", "hsk4"]),
  kind: z.enum(["letter", "essay", "short_writing", "sentence_with_word"]),
  prompt: z.string().min(1).max(4000),
  requiredPoints: z.array(z.string().max(300)).max(10).default([]),
  register: z.enum(["formal", "informal"]).optional(),
  letterType: z.string().max(40).optional(),
  essayType: z.string().max(40).optional(),
  minWords: z.number().int().positive().optional(),
  minChars: z.number().int().positive().optional(),
  mustUse: z.array(z.string().max(100)).max(10).default([]),
  /** Các ID lý thuyết AI được phép gắn cho lỗi (kèm tên) — để link "Xem lại" luôn đúng. */
  theory: z.array(z.object({ id: z.string().max(60), title: z.string().max(200) })).max(80).default([]),
  /** Bài mẫu đã biết mức điểm của chính đề này — mốc hiệu chỉnh để AI không chấm quá dễ (plan.md 11.2). */
  anchors: z.array(z.object({ band: z.number().min(0).max(10), text: z.string().max(4000) })).max(3).default([]),
  text: z.string().min(1).max(8000),
});

export type GradeWritingRequest = z.infer<typeof GradeWritingRequestSchema>;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const half = (n: number) => Math.round(n * 2) / 2;

/** Đếm từ (tiếng Anh) hoặc chữ Hán (tiếng Trung). */
export function countWords(text: string, course: "vstep" | "hsk4"): number {
  if (course === "hsk4") return (text.match(/\p{Script=Han}/gu) ?? []).length;
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Kẹp điểm về 0–10 (bước 0.5), bỏ tag lý thuyết không có trong danh sách cho phép. */
export function normalizeFeedback(out: WritingFeedbackOutput, allowedTags: string[]): WritingFeedbackOutput {
  const allowed = new Set(allowedTags);
  const criteria = CRITERIA_KEYS.map((key) => {
    const c = out.criteria.find((x) => x.key === key);
    return { key, score: half(clamp(c?.score ?? 0, 0, 10)), comment: c?.comment ?? "" };
  });
  return {
    ...out,
    overall: half(clamp(out.overall, 0, 10)),
    criteria,
    errors: out.errors.slice(0, 30).map((e) => ({ ...e, theoryTag: e.theoryTag && allowed.has(e.theoryTag) ? e.theoryTag : null })),
  };
}

export const CRITERIA_LABEL: Record<(typeof CRITERIA_KEYS)[number], string> = {
  task: "Hoàn thành nhiệm vụ",
  organization: "Tổ chức bài",
  vocabulary: "Từ vựng",
  grammar: "Ngữ pháp",
};
