"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ListChecks, RotateCcw, Zap } from "lucide-react";
import type { Question } from "@/schemas/question";
import { grade, isAnswered, isGradable, maxScore, PASS_PERCENT, percent, type GradableQuestion, type Response } from "@/lib/grading/objective";
import { recordExerciseResult } from "@/lib/progress/local";
import { useLesson } from "../lesson-context";
import { QuestionCard } from "./question-card";

type Mode = "instant" | "exam";

/** Lấy (id, tags) các phần sai của một câu — câu nhóm thì tính theo từng câu con. */
function wrongParts(q: GradableQuestion, r: Response | undefined): { questionId: string; tags: string[] }[] {
  const res = grade(q, r);
  if (res.correct) return [];
  if (q.type === "reading_passage")
    return q.questions.filter((s) => !res.parts?.[s.id]).map((s) => ({ questionId: s.id, tags: s.theoryTags }));
  return [{ questionId: q.id, tags: q.theoryTags }];
}

function tagsOf(q: GradableQuestion): string[] {
  return q.type === "reading_passage" ? q.questions.flatMap((s) => s.theoryTags) : q.theoryTags;
}

export function ExerciseRunner({ exercises, practicePool }: { exercises: Question[]; practicePool: Question[] }) {
  const { course, courseId, lessonId, theory } = useLesson();
  const questions = useMemo(() => exercises.filter(isGradable), [exercises]);

  // Ngân hàng "câu tương tự": câu đơn (không phải bài đọc) cùng tag lý thuyết.
  const similarOf = useMemo(() => {
    const pool = [...practicePool, ...exercises].filter(isGradable).filter((q) => q.type !== "reading_passage");
    return (q: GradableQuestion) => {
      const tags = new Set(tagsOf(q));
      return pool.filter((p) => p.id !== q.id && tagsOf(p).some((t) => tags.has(t)));
    };
  }, [practicePool, exercises]);

  const [mode, setMode] = useState<Mode | null>(null);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState<{ pct: number; score: number; max: number; weakTags: [string, number][] } | null>(null);

  const total = questions.reduce((n, q) => n + maxScore(q), 0);
  const answeredCount = questions.filter((q) => isAnswered(q, responses[q.id])).length;

  function finalize(allResponses: Record<string, Response>) {
    let score = 0;
    const wrong: { questionId: string; tags: string[] }[] = [];
    for (const q of questions) {
      score += grade(q, allResponses[q.id]).score;
      wrong.push(...wrongParts(q, allResponses[q.id]));
    }
    const pct = percent(score, total);
    recordExerciseResult(courseId, lessonId, pct, wrong, pct >= PASS_PERCENT);
    const counts = new Map<string, number>();
    for (const w of wrong) for (const t of new Set(w.tags)) counts.set(t, (counts.get(t) ?? 0) + 1);
    setFinished({ pct, score, max: total, weakTags: [...counts.entries()].sort((a, b) => b[1] - a[1]) });
  }

  function checkOne(id: string) {
    const next = { ...revealed, [id]: true };
    setRevealed(next);
    if (questions.every((q) => next[q.id])) finalize(responses);
  }

  function submitAll() {
    const unanswered = questions.length - answeredCount;
    if (unanswered > 0 && !window.confirm(`Còn ${unanswered} câu chưa làm. Vẫn nộp bài?`)) return;
    setRevealed(Object.fromEntries(questions.map((q) => [q.id, true])));
    finalize(responses);
  }

  function reset() {
    setResponses({});
    setRevealed({});
    setFinished(null);
    setMode(null);
    window.scrollTo({ top: 0 });
  }

  if (!mode)
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <ModeCard
          icon={<Zap />}
          title="Chấm từng câu"
          text="Làm câu nào chấm câu đó, xem giải thích ngay. Phù hợp khi mới học."
          onClick={() => setMode("instant")}
        />
        <ModeCard
          icon={<ListChecks />}
          title="Nộp cả bài"
          text="Làm hết rồi mới chấm — giống khi thi. Phù hợp để tự kiểm tra."
          onClick={() => setMode("exam")}
        />
        <p className="text-sm text-muted sm:col-span-2">
          {questions.length} câu · {total} điểm · cần đạt ≥{PASS_PERCENT}% để mở bước tiếp theo.
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {/* Thanh tiến độ */}
      <div className="sticky top-14 z-10 rounded-xl border border-border bg-card/95 px-4 py-2 backdrop-blur md:top-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{mode === "instant" ? "Chấm từng câu" : "Nộp cả bài"}</span>
          <span className="text-muted">
            Đã làm {answeredCount}/{questions.length}
          </span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-accent-soft">
          <div
            className="h-full rounded-full bg-linear-to-r from-accent to-accent-2 transition-all"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </div>

      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          q={q}
          index={i + 1}
          value={responses[q.id]}
          onChange={(v) => setResponses((r) => ({ ...r, [q.id]: v }))}
          revealed={!!revealed[q.id]}
          onCheck={mode === "instant" ? () => checkOne(q.id) : undefined}
          similar={similarOf(q)}
        />
      ))}

      {mode === "exam" && !finished && (
        <button
          type="button"
          onClick={submitAll}
          className="rounded-xl bg-accent px-6 py-3 text-lg font-semibold text-accent-foreground shadow transition hover:brightness-110"
        >
          Nộp bài
        </button>
      )}

      {finished && (
        <section
          className={`rounded-2xl border-2 p-5 ${finished.pct >= PASS_PERCENT ? "border-success bg-success-soft" : "border-warn bg-warn-soft"}`}
        >
          <p className="text-sm font-medium text-muted">Kết quả</p>
          <p className="text-4xl font-bold">
            {finished.pct}%{" "}
            <span className="text-base font-medium text-muted">
              ({finished.score}/{finished.max} điểm)
            </span>
          </p>
          <p className="mt-1 font-medium">
            {finished.pct >= PASS_PERCENT
              ? "Đạt! Bạn có thể sang bước Áp dụng thực tế."
              : `Chưa đạt ${PASS_PERCENT}%. Ôn lại các điểm dưới đây rồi làm lại nhé.`}
          </p>

          {finished.weakTags.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-semibold">Điểm cần ôn (số lỗi):</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {finished.weakTags.map(([tag, n]) => {
                  const e = theory[tag];
                  return (
                    <li key={tag}>
                      {e ? (
                        <Link
                          href={`/${course}/learn/${e.lessonId}#${e.anchor}`}
                          className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm font-medium text-accent hover:underline"
                        >
                          <BookOpen size={14} /> {e.title} · {n}
                        </Link>
                      ) : (
                        <span className="rounded-full bg-card px-3 py-1 text-sm">
                          {tag} · {n}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-accent bg-card px-4 py-2 font-semibold text-accent"
            >
              <RotateCcw size={16} /> Làm lại
            </button>
            {finished.pct >= PASS_PERCENT && (
              <Link
                href={`/${course}/learn/${lessonId}/apply`}
                className="inline-flex items-center gap-1 rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground"
              >
                Áp dụng thực tế <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function ModeCard({ icon, title, text, onClick }: { icon: React.ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-2 rounded-2xl border-2 border-border bg-card p-5 text-left shadow-sm transition hover:border-accent hover:shadow"
    >
      <span className="rounded-xl bg-linear-to-br from-accent to-accent-2 p-2 text-white">{icon}</span>
      <span className="text-lg font-semibold">{title}</span>
      <span className="text-sm text-muted">{text}</span>
    </button>
  );
}
