"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { theoryHref } from "@/lib/theory-href";
import { ArrowRight, BookOpen, ListChecks, RotateCcw, Timer, Zap } from "lucide-react";
import type { Question } from "@/schemas/question";
import { grade, isAnswered, isGradable, maxScore, partResults, PASS_PERCENT, percent, type GradableQuestion, type Response } from "@/lib/grading/objective";
import { recordAnswers, recordExerciseResult } from "@/lib/store/actions";
import { useLesson } from "../lesson-context";
import { QuestionCard } from "./question-card";

type Mode = "instant" | "exam";

function tagsOf(q: GradableQuestion): string[] {
  return q.type === "reading_passage" || q.type === "listening_group" ? q.questions.flatMap((s) => s.theoryTags) : q.theoryTags;
}

/**
 * Làm bài: bài tập của bài học (context="lesson") hoặc luyện thi theo dạng (context="practice").
 * Luyện thi: chế độ "Thi" có đồng hồ (hết giờ tự nộp) và audio chỉ nghe đúng số lần quy định.
 */
export function ExerciseRunner({
  exercises,
  practicePool,
  context = "lesson",
  timeLimitMinutes,
}: {
  exercises: Question[];
  practicePool: Question[];
  context?: "lesson" | "practice";
  timeLimitMinutes?: number;
}) {
  const { course, courseId, lessonId, theory } = useLesson();
  const questions = useMemo(() => exercises.filter(isGradable), [exercises]);

  // Ngân hàng "câu tương tự": câu đơn (không phải bài đọc) cùng tag lý thuyết.
  const similarOf = useMemo(() => {
    const pool = [...practicePool, ...exercises].filter(isGradable).filter((q) => q.type !== "reading_passage" && q.type !== "listening_group");
    return (q: GradableQuestion) => {
      const tags = new Set(tagsOf(q));
      return pool.filter((p) => p.id !== q.id && tagsOf(p).some((t) => tags.has(t)));
    };
  }, [practicePool, exercises]);

  const [mode, setMode] = useState<Mode | null>(null);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState<{ pct: number; score: number; max: number; weakTags: [string, number][] } | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const responsesRef = useRef(responses);
  useEffect(() => {
    responsesRef.current = responses;
  }, [responses]);

  const total = questions.reduce((n, q) => n + maxScore(q), 0);
  const answeredCount = questions.filter((q) => isAnswered(q, responses[q.id])).length;

  /** `alreadyRecorded`: chế độ chấm từng câu đã ghi sổ lỗi từng câu lúc bấm "Kiểm tra" → chỉ ghi điểm bài. */
  function finalize(allResponses: Record<string, Response>, alreadyRecorded: boolean) {
    let score = 0;
    const parts = questions.flatMap((q) => {
      score += grade(q, allResponses[q.id]).score;
      return partResults(q, allResponses[q.id]);
    });
    const wrong = parts.filter((p) => !p.correct);
    const pct = percent(score, total);
    if (context === "lesson") recordExerciseResult(courseId, lessonId, pct, alreadyRecorded ? [] : parts, pct >= PASS_PERCENT);
    else if (!alreadyRecorded) recordAnswers(courseId, parts);
    setDeadline(null);
    const counts = new Map<string, number>();
    for (const w of wrong) for (const t of new Set(w.tags)) counts.set(t, (counts.get(t) ?? 0) + 1);
    setFinished({ pct, score, max: total, weakTags: [...counts.entries()].sort((a, b) => b[1] - a[1]) });
  }

  function checkOne(id: string) {
    const q = questions.find((x) => x.id === id)!;
    // Ghi ngay vào sổ lỗi sai & thống kê — không mất nếu rời trang giữa chừng
    recordAnswers(courseId, partResults(q, responses[id]), lessonId || undefined);
    const next = { ...revealed, [id]: true };
    setRevealed(next);
    if (questions.every((x) => next[x.id])) finalize(responses, true);
  }

  function submitAll(force = false) {
    const unanswered = questions.length - answeredCount;
    if (!force && unanswered > 0 && !window.confirm(`Còn ${unanswered} câu chưa làm. Vẫn nộp bài?`)) return;
    setRevealed(Object.fromEntries(questions.map((q) => [q.id, true])));
    finalize(responsesRef.current, false);
  }

  // Đồng hồ chế độ thi: hết giờ → tự nộp bài
  const submitRef = useRef(submitAll);
  useEffect(() => {
    submitRef.current = submitAll;
  });
  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= deadline) {
        clearInterval(t);
        submitRef.current(true);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline]);

  function start(m: Mode) {
    setMode(m);
    if (m === "exam" && timeLimitMinutes) {
      const n = Date.now();
      setNow(n);
      setDeadline(n + timeLimitMinutes * 60_000);
    }
  }
  const left = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;

  function reset() {
    setResponses({});
    setRevealed({});
    setFinished(null);
    setMode(null);
    setDeadline(null);
    window.scrollTo({ top: 0 });
  }

  if (!mode)
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <ModeCard
          icon={<Zap />}
          title={context === "practice" ? "Chế độ Học" : "Chấm từng câu"}
          text={
            context === "practice"
              ? "Chấm từng câu, xem giải thích ngay, nghe lại thoải mái, không tính giờ."
              : "Làm câu nào chấm câu đó, xem giải thích ngay. Phù hợp khi mới học."
          }
          onClick={() => start("instant")}
        />
        <ModeCard
          icon={<ListChecks />}
          title={context === "practice" ? "Chế độ Thi" : "Nộp cả bài"}
          text={
            context === "practice"
              ? `Giống phòng thi: ${timeLimitMinutes ? `${timeLimitMinutes} phút, hết giờ tự nộp; ` : ""}bài nghe chỉ phát đúng số lần quy định.`
              : "Làm hết rồi mới chấm — giống khi thi. Phù hợp để tự kiểm tra."
          }
          onClick={() => start("exam")}
        />
        <p className="text-sm text-muted sm:col-span-2">
          {total} câu{context === "lesson" ? ` · cần đạt ≥${PASS_PERCENT}% để mở bước tiếp theo` : ""}.
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {/* Thanh tiến độ */}
      <div className="sticky top-14 z-10 rounded-xl border border-border bg-card/95 px-4 py-2 backdrop-blur md:top-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            {context === "practice" ? (mode === "instant" ? "Chế độ Học" : "Chế độ Thi") : mode === "instant" ? "Chấm từng câu" : "Nộp cả bài"}
          </span>
          {left !== null && !finished && (
            <span className={`inline-flex items-center gap-1 font-mono font-semibold ${left < 60 ? "text-danger" : "text-accent"}`}>
              <Timer size={16} /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          )}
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
          examMode={mode === "exam"}
        />
      ))}

      {mode === "exam" && !finished && (
        <button
          type="button"
          onClick={() => submitAll()}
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
            {context === "practice"
              ? "Câu sai đã được ghi vào Sổ lỗi sai. Xem giải thích từng câu ở trên."
              : finished.pct >= PASS_PERCENT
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
                          href={theoryHref(course, e)}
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
            {context === "lesson" && finished.pct >= PASS_PERCENT && (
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
