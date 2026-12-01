"use client";

import Link from "next/link";
import { theoryHref } from "@/lib/theory-href";
import { BookOpen, Printer } from "lucide-react";
import { PASS_PERCENT } from "@/lib/grading/objective";
import { isLessonDone, useLessonProgress } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";

/** Phần cá nhân của trang tổng kết: điểm + lỗi bạn mắc trong bài (F10). */
export function PersonalSummary({ questionText }: { questionText: Record<string, string> }) {
  const { course, courseId, lessonId, theory, lang } = useLesson();
  const p = useLessonProgress(courseId, lessonId);
  const data = useCourseData(courseId);
  if (!p || !data) return <div className="h-24 animate-pulse rounded-2xl bg-card" />;

  const mistakes = Object.values(data.mistakes)
    .filter((m) => m.lessonId === lessonId)
    .sort((a, b) => b.count - a.count);
  const byTag = new Map<string, number>();
  for (const m of mistakes) for (const t of m.tags) byTag.set(t, (byTag.get(t) ?? 0) + m.count);
  const weak = [...byTag.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="text-lg font-bold">Kết quả của bạn</h2>
      {p.bestScore === undefined ? (
        <p className="mt-1 text-muted">
          Bạn chưa làm bài tập.{" "}
          <Link href={`/${course}/learn/${lessonId}/exercises`} className="font-medium text-accent hover:underline">
            Làm bài tập →
          </Link>
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-3">
          <Stat label="Điểm cao nhất" value={`${p.bestScore}%`} good={p.bestScore >= PASS_PERCENT} />
          <Stat label="Lần gần nhất" value={`${p.lastScore}%`} good={(p.lastScore ?? 0) >= PASS_PERCENT} />
          <Stat label="Số lần làm" value={String(p.attempts ?? 0)} />
          <Stat label="Trạng thái bài" value={isLessonDone(p) ? "Hoàn thành" : "Đang học"} good={isLessonDone(p)} />
        </div>
      )}

      {weak.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">Điểm lý thuyết bạn hay sai</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {weak.map(([tag, n]) => {
              const e = theory[tag];
              return (
                <li key={tag}>
                  <Link
                    href={e ? theoryHref(course, e) : "#"}
                    className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-3 py-1 text-sm font-medium text-danger hover:underline"
                  >
                    <BookOpen size={14} /> {e?.title ?? tag} · sai {n} lần
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {mistakes.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">Các câu đã làm sai ({mistakes.length})</h3>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {mistakes.slice(0, 12).map((m) => (
              <li key={m.questionId} className="rounded-lg bg-danger-soft/50 px-3 py-1.5">
                <span lang={lang} className={lang === "zh" ? "zh" : ""}>
                  {questionText[m.questionId] ?? m.questionId}
                </span>
                <span className="ml-2 text-muted">
                  · sai {m.count} lần{m.resolved ? " · đã khắc phục ✓" : ""}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Xem toàn bộ & luyện lại điểm yếu trong mục Sổ lỗi sai.</p>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className={`rounded-xl px-4 py-2 ${good === undefined ? "bg-accent-soft" : good ? "bg-success-soft" : "bg-warn-soft"}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  );
}

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1 rounded-xl border-2 border-accent px-4 py-2 font-semibold text-accent hover:bg-accent-soft print:hidden"
    >
      <Printer size={16} /> In / Lưu PDF
    </button>
  );
}
