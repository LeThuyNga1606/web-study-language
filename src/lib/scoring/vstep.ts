/**
 * Quy đổi điểm thi thử VSTEP (plan.md 4.1): mỗi kỹ năng thang 10, điểm chung = trung bình các kỹ năng, làm tròn 0.5.
 * Nghe/Đọc: bảng quy đổi chính thức không công bố → quy đổi tuyến tính (ước tính).
 * Viết: Task 1 trọng số 1, Task 2 trọng số 2 (theo cấu hình đề).
 */

export type Skill = "listening" | "reading" | "writing" | "speaking";
export const SKILLS: Skill[] = ["listening", "reading", "writing", "speaking"];
export const SKILL_LABEL: Record<Skill, string> = { listening: "Nghe", reading: "Đọc", writing: "Viết", speaking: "Nói" };

export const halfRound = (n: number) => Math.round(n * 2) / 2;

/** Nghe / Đọc: số câu đúng → thang 10. */
export function objectiveScore(correct: number, total: number): number {
  return total > 0 ? halfRound((correct / total) * 10) : 0;
}

/** Viết: (Task 1 × w1 + Task 2 × w2) / (w1 + w2). */
export function writingScore(task1: number, task2: number, w1 = 1, w2 = 2): number {
  return halfRound((task1 * w1 + task2 * w2) / (w1 + w2));
}

export type SkillScores = Partial<Record<Skill, number>>;

/** Điểm chung = trung bình các kỹ năng ĐÃ có điểm (kèm số kỹ năng để biết là tạm tính hay đủ 4). */
export function overallScore(scores: SkillScores): { score: number | null; counted: number; complete: boolean } {
  const vals = SKILLS.map((s) => scores[s]).filter((v): v is number => typeof v === "number");
  if (!vals.length) return { score: null, counted: 0, complete: false };
  return { score: halfRound(vals.reduce((a, b) => a + b, 0) / vals.length), counted: vals.length, complete: vals.length === SKILLS.length };
}

export type Band = { label: string; min: number; max: number };

export function bandFor(score: number, bands: Band[]): string {
  return bands.find((b) => score >= b.min && score <= b.max)?.label ?? bands.find((b) => score < b.min)?.label ?? "—";
}

/** Đạt mục tiêu B2 (≥ 6.0)? */
export const reachedB2 = (score: number) => score >= 6;
