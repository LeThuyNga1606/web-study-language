import { z } from "zod";

/**
 * Chấm bài Nói bằng AI (plan.md F14, 11.3) — Gemini nghe trực tiếp file ghi âm.
 * Hai chế độ:
 *  - "answer": trả lời theo đề thi (VSTEP Part 1–3, HSKK) — có thể gồm nhiều đoạn ghi âm (mỗi câu hỏi một đoạn).
 *  - "shadow": đọc lại một câu mẫu — so từng từ/chữ (tiếng Trung: cả thanh điệu).
 */

export const SPEAKING_KEYS = ["task", "fluency", "pronunciation", "vocabulary", "grammar"] as const;

export const SpeakingFeedbackOutputSchema = z.object({
  // Thứ tự: chép lời → soi lỗi → RỒI mới cho điểm
  segments: z.array(z.object({ question: z.string(), transcript: z.string(), comment: z.string() })),
  errors: z.array(
    z.object({
      quote: z.string(),
      type: z.enum(["grammar", "vocabulary", "pronunciation"]),
      fix: z.string(),
      explain: z.string(),
      theoryTag: z.string().nullable(),
    }),
  ),
  pronunciation: z.array(z.object({ word: z.string(), issue: z.string(), tip: z.string() })),
  strengths: z.array(z.string()),
  criteria: z.array(z.object({ key: z.enum(SPEAKING_KEYS), score: z.number(), comment: z.string() })),
  overall: z.number(),
  improvedAnswer: z.string(),
  nextSteps: z.array(z.string()),
});
export type SpeakingFeedbackOutput = z.infer<typeof SpeakingFeedbackOutputSchema>;

export const ShadowFeedbackOutputSchema = z.object({
  transcript: z.string(),
  words: z.array(
    z.object({
      text: z.string(),
      status: z.enum(["ok", "mispronounced", "missing", "extra"]),
      note: z.string(),
    }),
  ),
  tips: z.array(z.string()),
  accuracy: z.number(),
});
export type ShadowFeedbackOutput = z.infer<typeof ShadowFeedbackOutputSchema>;

export const GradeSpeakingMetaSchema = z.object({
  course: z.enum(["vstep", "hsk4"]),
  mode: z.enum(["answer", "shadow"]),
  /** Tên phần thi, vd. "VSTEP Speaking Part 2" */
  partLabel: z.string().max(100).default(""),
  prompt: z.string().max(3000).default(""),
  cues: z.array(z.string().max(500)).max(10).default([]),
  /** Câu mẫu cần đọc (shadow) */
  targetText: z.string().max(1000).optional(),
  /** Mỗi đoạn ghi âm tương ứng một câu hỏi (audio_0, audio_1…) */
  questions: z.array(z.string().max(500)).min(1).max(8),
  theory: z.array(z.object({ id: z.string().max(60), title: z.string().max(200) })).max(80).default([]),
});
export type GradeSpeakingMeta = z.infer<typeof GradeSpeakingMetaSchema>;

export type SpeakingFeedback = SpeakingFeedbackOutput & { model: string; gradedAt: string; durationSec: number };
export type ShadowFeedback = ShadowFeedbackOutput & { model: string; gradedAt: string };

export const SPEAKING_LABEL: Record<(typeof SPEAKING_KEYS)[number], string> = {
  task: "Hoàn thành nhiệm vụ",
  fluency: "Độ trôi chảy",
  pronunciation: "Phát âm",
  vocabulary: "Từ vựng",
  grammar: "Ngữ pháp",
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const half = (n: number) => Math.round(n * 2) / 2;

export function normalizeSpeaking(out: SpeakingFeedbackOutput, allowedTags: string[]): SpeakingFeedbackOutput {
  const allowed = new Set(allowedTags);
  return {
    ...out,
    overall: half(clamp(out.overall, 0, 10)),
    criteria: SPEAKING_KEYS.map((key) => {
      const c = out.criteria.find((x) => x.key === key);
      return { key, score: half(clamp(c?.score ?? 0, 0, 10)), comment: c?.comment ?? "" };
    }),
    errors: out.errors.slice(0, 20).map((e) => ({ ...e, theoryTag: e.theoryTag && allowed.has(e.theoryTag) ? e.theoryTag : null })),
  };
}

export function normalizeShadow(out: ShadowFeedbackOutput): ShadowFeedbackOutput {
  return { ...out, accuracy: Math.round(clamp(out.accuracy, 0, 100)) };
}

/* --------------------------------- Prompt --------------------------------- */

const VSTEP_SPEAKING = `Bạn là giám khảo chấm VSTEP Speaking (bậc 3–5). Bạn NGHE trực tiếp các file ghi âm của thí sinh.
Chấm 5 tiêu chí, thang 0–10 (bước 0.5):
- task: trả lời đúng & đủ câu hỏi/nhiệm vụ, phát triển ý (lý do, ví dụ), đủ thời lượng; Part 2 phải chọn 1 phương án và so sánh với các phương án còn lại; Part 3 phải dùng sơ đồ ý và có ý riêng.
- fluency: độ trôi chảy, tốc độ, ngập ngừng/ngắt quãng dài, tự sửa lỗi, dùng từ nối/từ đệm tự nhiên.
- pronunciation: âm, trọng âm từ, ngữ điệu, âm cuối (lỗi hay gặp của người Việt: bỏ âm cuối /s/ /t/ /d/, /θ/ /ð/, trọng âm sai), độ dễ hiểu.
- vocabulary: độ rộng, độ chính xác, collocation.
- grammar: đa dạng cấu trúc & độ chính xác.
Mốc: 4.0–5.5 ≈ B1; 6.0–8.0 ≈ B2; 8.5–10 ≈ C1. Câu trả lời quá ngắn (vài câu) → task và fluency tối đa 5. 9+ chỉ cho người nói gần như bản ngữ.`;

const HSK_SPEAKING = `Bạn là giám khảo chấm thi nói tiếng Trung (HSKK trung cấp / HSK cấp 4). Bạn NGHE trực tiếp các file ghi âm.
Chấm 5 tiêu chí, thang 0–10 (bước 0.5):
- task: trả lời đúng đề, đủ ý, đủ thời lượng.
- fluency: trôi chảy, ít ngập ngừng.
- pronunciation: thanh mẫu, vận mẫu và ĐẶC BIỆT là THANH ĐIỆU (biến điệu 一/不, thanh 3 liền nhau), độ dễ hiểu.
- vocabulary: từ đúng nghĩa, đúng cấp độ HSK 4.
- grammar: trật tự từ, bổ ngữ, 了/过/着, 把/被, lượng từ.`;

const RULES = `QUY TẮC:
- Chỉ trả về MỘT đối tượng JSON đúng cấu trúc. Nhận xét bằng TIẾNG VIỆT; trích dẫn & sửa lỗi bằng ngôn ngữ thí sinh nói.
- segments: với MỖI file ghi âm theo đúng thứ tự, chép lại NGUYÊN VĂN những gì thí sinh nói (kể cả lỗi; ghi "(im lặng)" nếu không nói), và một nhận xét ngắn.
- Soi lỗi TRƯỚC (errors, pronunciation) rồi mới cho điểm. errors.theoryTag chỉ chọn từ danh sách ID được cung cấp, không khớp thì null.
- pronunciation: các từ/âm phát âm chưa đúng (tiếng Trung ghi rõ thanh điệu đúng, vd. "mā → mà").
- improvedAnswer: câu trả lời mẫu tốt hơn dựa trên ý của thí sinh (cùng ngôn ngữ, văn nói tự nhiên).
- Chấm trung thực, không nâng điểm để động viên.
CẤU TRÚC JSON (giữ thứ tự):
{"segments":[{"question":string,"transcript":string,"comment":string}],"errors":[{"quote":string,"type":"grammar"|"vocabulary"|"pronunciation","fix":string,"explain":string,"theoryTag":string|null}],"pronunciation":[{"word":string,"issue":string,"tip":string}],"strengths":[string],"criteria":[{"key":"task"|"fluency"|"pronunciation"|"vocabulary"|"grammar","score":number,"comment":string}],"overall":number,"improvedAnswer":string,"nextSteps":[string]}`;

const SHADOW = `Bạn là giáo viên luyện phát âm. Người học đọc lại một CÂU MẪU; bạn NGHE file ghi âm và so với câu mẫu.
- transcript: chép nguyên văn những gì người học thực sự nói.
- words: đi lần lượt TỪNG TỪ của câu mẫu (tiếng Trung: từng từ/chữ, kèm pinyin có dấu thanh trong note nếu sai): status "ok" | "mispronounced" (đọc sai âm/trọng âm/thanh điệu) | "missing" (bỏ sót); thêm mục "extra" cho từ thừa. note bằng tiếng Việt, ngắn, chỉ rõ sai gì và đọc đúng thế nào ("ok" thì note rỗng).
- accuracy: 0–100, tỷ lệ từ đọc đúng có tính mức độ lỗi.
- tips: 1–3 lời khuyên cụ thể bằng tiếng Việt.
Chỉ trả về MỘT đối tượng JSON: {"transcript":string,"words":[{"text":string,"status":"ok"|"mispronounced"|"missing"|"extra","note":string}],"tips":[string],"accuracy":number}`;

export function buildSpeakingPrompt(m: GradeSpeakingMeta): { system: string; intro: string; segmentLabel: (i: number) => string } {
  if (m.mode === "shadow") {
    return {
      system: SHADOW,
      intro: `NGÔN NGỮ: ${m.course === "hsk4" ? "tiếng Trung phổ thông" : "tiếng Anh"}\nCÂU MẪU:\n"""\n${m.targetText ?? ""}\n"""\nFile ghi âm của người học ở ngay sau.`,
      segmentLabel: () => "Ghi âm của người học:",
    };
  }
  const system = `${m.course === "hsk4" ? HSK_SPEAKING : VSTEP_SPEAKING}\n\n${RULES}`;
  const intro = [
    m.partLabel && `PHẦN THI: ${m.partLabel}`,
    m.prompt && `ĐỀ:\n"""\n${m.prompt}\n"""`,
    m.cues.length ? `GỢI Ý / PHƯƠNG ÁN / SƠ ĐỒ Ý:\n${m.cues.map((c) => `- ${c}`).join("\n")}` : "",
    m.theory.length ? `ID LÝ THUYẾT ĐƯỢC PHÉP GẮN CHO LỖI:\n${m.theory.map((t) => `- ${t.id}: ${t.title}`).join("\n")}` : "",
    `Có ${m.questions.length} file ghi âm, mỗi file là câu trả lời cho một câu hỏi theo thứ tự dưới đây.`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { system, intro, segmentLabel: (i) => `Câu hỏi ${i + 1}: ${m.questions[i]}\nCâu trả lời của thí sinh (ghi âm):` };
}
