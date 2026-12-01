import type { Question } from "@/schemas/question";

/**
 * Chấm câu khách quan (plan.md F07, F08). Hàm thuần — dùng ở client và trong test.
 * Mỗi câu đơn = 1 điểm; bài đọc/bài nghe = 1 điểm mỗi câu con; điền câu vào bài = 1 điểm mỗi chỗ trống.
 */

export const GRADABLE_TYPES = [
  "single_choice",
  "multi_choice",
  "true_false",
  "fill_blank",
  "word_bank_fill",
  "reorder",
  "reading_passage",
  "listening_group",
  "passage_sentence_fill",
] as const;

export type GradableType = (typeof GRADABLE_TYPES)[number];
export type GradableQuestion = Extract<Question, { type: GradableType }>;

export function isGradable(q: Question): q is GradableQuestion {
  return (GRADABLE_TYPES as readonly string[]).includes(q.type);
}

/** Câu trả lời của người học theo từng loại câu. */
export type Response =
  | number // single_choice, word_bank_fill: chỉ số phương án
  | number[] // multi_choice: các chỉ số đã chọn; passage_sentence_fill: phương án cho từng chỗ trống (-1 = bỏ trống)
  | boolean // true_false
  | string // fill_blank
  | string[] // reorder: các token theo thứ tự đã xếp
  | Record<string, number>; // reading_passage / listening_group: id câu con → chỉ số phương án

export type GradeResult = {
  score: number;
  max: number;
  correct: boolean; // đúng hoàn toàn
  /** Kết quả từng phần nhỏ (câu con / chỗ trống) — key là id câu con hoặc "blank-1"… */
  parts?: Record<string, boolean>;
};

/** Chuẩn hóa câu trả lời gõ tay: bỏ khoảng trắng thừa, chữ thường, dấu nháy cong, dấu câu cuối. */
export function normalizeTyped(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?。！？]+$/u, "")
    .toLowerCase();
}

/** Tiếng Trung: bỏ hết khoảng trắng và dấu câu khi so sánh. */
function normalizeHan(s: string): string {
  return s.replace(/[\s，。！？、；：,.!?;:]/gu, "");
}

const hasHan = (s: string) => /\p{Script=Han}/u.test(s);

function typedMatches(given: string, accepted: string[]): boolean {
  const g = normalizeTyped(given);
  if (!g) return false;
  return accepted.some((a) => {
    const n = normalizeTyped(a);
    return hasHan(a) ? normalizeHan(n) === normalizeHan(g) : n === g;
  });
}

function sameSet(a: number[], b: number[]) {
  return a.length === b.length && [...a].sort().join(",") === [...b].sort().join(",");
}

function result(parts: Record<string, boolean>): GradeResult {
  const values = Object.values(parts);
  const score = values.filter(Boolean).length;
  return { score, max: values.length, correct: score === values.length, parts };
}

function single(ok: boolean): GradeResult {
  return { score: ok ? 1 : 0, max: 1, correct: ok };
}

export function maxScore(q: GradableQuestion): number {
  if (q.type === "reading_passage" || q.type === "listening_group") return q.questions.length;
  if (q.type === "passage_sentence_fill") return q.answers.length;
  return 1;
}

/** Chấm một câu. `response` undefined = chưa trả lời → 0 điểm. */
export function grade(q: GradableQuestion, response: Response | undefined): GradeResult {
  switch (q.type) {
    case "single_choice":
    case "word_bank_fill":
      return single(response === q.answer);
    case "true_false":
      return single(response === q.answer);
    case "multi_choice":
      return single(Array.isArray(response) && sameSet(response as number[], q.answers));
    case "fill_blank":
      return single(typeof response === "string" && typedMatches(response, q.accepted));
    case "reorder": {
      const given = Array.isArray(response) ? (response as string[]) : [];
      return single(q.accepted.some((order) => order.length === given.length && order.every((t, i) => t === given[i])));
    }
    case "reading_passage":
    case "listening_group": {
      const r = (response && typeof response === "object" && !Array.isArray(response) ? response : {}) as Record<string, number>;
      return result(Object.fromEntries(q.questions.map((s) => [s.id, r[s.id] === s.answer])));
    }
    case "passage_sentence_fill": {
      const r = Array.isArray(response) ? (response as number[]) : [];
      return result(Object.fromEntries(q.answers.map((a, i) => [`blank-${i + 1}`, r[i] === a])));
    }
  }
}

/** Đã trả lời đủ để chấm chưa (dùng cho nút "Kiểm tra"). */
export function isAnswered(q: GradableQuestion, response: Response | undefined): boolean {
  if (response === undefined) return false;
  switch (q.type) {
    case "fill_blank":
      return typeof response === "string" && response.trim() !== "";
    case "multi_choice":
      return Array.isArray(response) && response.length > 0;
    case "reorder":
      return Array.isArray(response) && response.length === q.tokens.length;
    case "reading_passage":
    case "listening_group":
      return typeof response === "object" && Object.keys(response).length === q.questions.length;
    case "passage_sentence_fill":
      return Array.isArray(response) && q.answers.every((_, i) => typeof (response as number[])[i] === "number" && (response as number[])[i] >= 0);
    default:
      return true;
  }
}

/** Tách kết quả theo phần nhỏ nhất (câu đơn / câu con) để ghi sổ lỗi sai & thống kê. */
export function partResults(
  q: GradableQuestion,
  response: Response | undefined,
): { questionId: string; tags: string[]; skill: string; correct: boolean }[] {
  const r = grade(q, response);
  if (q.type === "reading_passage" || q.type === "listening_group")
    return q.questions.map((s) => ({ questionId: s.id, tags: s.theoryTags, skill: q.skill, correct: !!r.parts?.[s.id] }));
  return [{ questionId: q.id, tags: q.theoryTags, skill: q.skill, correct: r.correct }];
}

/** Điểm phần trăm, làm tròn. */
export function percent(score: number, max: number): number {
  return max === 0 ? 0 : Math.round((score / max) * 100);
}

export const PASS_PERCENT = 70;
