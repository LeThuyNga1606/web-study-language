import type { MockBundle } from "../content/load";
import { grade, isGradable, maxScore, partResults, type Response } from "../grading/objective";
import { objectiveScore } from "../scoring/vstep";
import type { AttemptResult } from "../store/types";

export type AnswerCall = { questionId: string; tags: string[]; skill: string; correct: boolean };

/**
 * Chấm các phần trắc nghiệm của một lần thi (Nghe, Đọc, Ngữ pháp & từ vựng). Viết/Nói chấm bằng AI ở báo cáo.
 * Trả về kết quả + danh sách từng câu (để ghi vào sổ lỗi sai & mức thành thạo).
 */
export function evaluateObjective(bundle: MockBundle, answers: Record<string, unknown>, sections: string[]): { result: AttemptResult; calls: AnswerCall[] } {
  const raw: AttemptResult["raw"] = {};
  const parts: AttemptResult["parts"] = {};
  const scores: AttemptResult["scores"] = {};
  const calls: AnswerCall[] = [];
  const tagCount = new Map<string, number>();

  for (const s of bundle.sections) {
    if (!sections.includes(s.id)) continue;
    let correct = 0;
    let total = 0;
    for (const p of s.parts) {
      let pc = 0;
      let pt = 0;
      for (const q of p.questions) {
        if (!isGradable(q)) continue;
        const resp = answers[q.id] as Response | undefined;
        const g = grade(q, resp);
        pc += g.score;
        pt += maxScore(q);
        for (const part of partResults(q, resp)) {
          calls.push({ questionId: part.questionId, tags: part.tags, skill: part.skill, correct: part.correct });
          if (!part.correct) for (const t of new Set(part.tags)) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
        }
      }
      if (pt > 0) parts[p.id] = { correct: pc, total: pt };
      correct += pc;
      total += pt;
    }
    if (total > 0) {
      raw[s.id] = { correct, total };
      if (s.id === "listening" || s.id === "reading") scores[s.id] = objectiveScore(correct, total);
    }
  }
  return { result: { scores, raw, parts, weakTags: [...tagCount.entries()].sort((a, b) => b[1] - a[1]) }, calls };
}
