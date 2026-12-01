import { isGradable, type GradableQuestion } from "./grading/objective";
import type { BankQuestion } from "./content/load";

/**
 * Tìm câu hỏi để luyện lại từ id lỗi sai.
 * Câu con trong bài đọc → dựng thành câu chọn 1 đáp án riêng (kèm tên bài đọc để nhớ ngữ cảnh).
 */
export function questionForId(id: string, questions: BankQuestion[], parentOf: Record<string, string>): GradableQuestion | null {
  const direct = questions.find((q) => q.id === id);
  if (direct) return isGradable(direct) ? direct : null;
  const parent = questions.find((q) => q.id === parentOf[id]);
  if (!parent || !("questions" in parent)) return null;
  const sub = parent.questions.find((s) => s.id === id);
  if (!sub) return null;
  // Câu nghe: giữ audio + lời thoại, chỉ hỏi lại đúng câu đã sai
  if (parent.type === "listening_group") return { ...parent, id: sub.id, questions: [sub] };
  return {
    id: sub.id,
    type: "single_choice",
    skill: parent.skill,
    difficulty: parent.difficulty,
    prompt: `${parent.type === "reading_passage" && parent.title ? `[Bài đọc: ${parent.title}] ` : ""}${sub.prompt}`,
    options: sub.options,
    answer: sub.answer,
    optionNotes: sub.optionNotes,
    explanation: sub.explanation,
    theoryTags: sub.theoryTags,
  };
}

/** Các câu (đơn) có gắn một tag lý thuyết — để "Luyện điểm này". */
export function questionsForTags(tags: string[], questions: BankQuestion[], parentOf: Record<string, string>, limit = 10): GradableQuestion[] {
  const want = new Set(tags);
  const out: GradableQuestion[] = [];
  for (const q of questions) {
    if (out.length >= limit) break;
    if ("questions" in q) {
      for (const s of q.questions)
        if (s.theoryTags.some((t) => want.has(t))) {
          const g = questionForId(s.id, questions, parentOf);
          if (g) out.push(g);
        }
    } else if (isGradable(q) && q.theoryTags.some((t) => want.has(t))) out.push(q);
  }
  return out.slice(0, limit);
}

/** Mức thành thạo (%) từ số lần đúng/sai — null khi chưa có dữ liệu (mục 7.3e). */
export function mastery(stat: { correct: number; wrong: number; aiErrors?: number } | undefined): number | null {
  if (!stat) return null;
  const total = stat.correct + stat.wrong + (stat.aiErrors ?? 0);
  return total === 0 ? null : Math.round((stat.correct / total) * 100);
}

export function masteryTone(m: number | null): "none" | "weak" | "mid" | "good" {
  if (m === null) return "none";
  return m < 60 ? "weak" : m < 80 ? "mid" : "good";
}
