"use client";

import Link from "next/link";
import { CheckCircle2, GraduationCap } from "lucide-react";
import type { MockBundle } from "@/lib/content/load";
import { grade, isGradable, maxScore, type Response } from "@/lib/grading/objective";
import { updateLesson } from "@/lib/store/actions";
import type { AttemptRecord } from "@/lib/store/types";
import { useLesson } from "../lesson-context";

const READY_PCT = 80;

/**
 * Báo cáo kiểm tra đầu vào (F03): trình độ ước tính từng phần + bài nào đã vững (có thể bỏ qua) / nên học trước.
 */
export function PlacementReport({ attempt, bundle, lessons }: { attempt: AttemptRecord; bundle: MockBundle; lessons: { id: string; title: string }[] }) {
  const { courseId, course } = useLesson();
  const result = attempt.result;
  if (!result) return null;

  // Độ chính xác theo bài học (chỉ phần ngữ pháp & từ vựng có gắn bài)
  const gv = bundle.sections.find((s) => s.id === "grammar")?.parts[0]?.questions.filter(isGradable) ?? [];
  const perLesson = new Map<string, { correct: number; total: number }>();
  for (const q of gv) {
    const lid = bundle.lessonOf?.[q.id];
    if (!lid) continue;
    const g = grade(q, attempt.answers[q.id] as Response | undefined);
    const cur = perLesson.get(lid) ?? { correct: 0, total: 0 };
    perLesson.set(lid, { correct: cur.correct + g.score, total: cur.total + maxScore(q) });
  }
  const rows = lessons.map((l) => {
    const r = perLesson.get(l.id);
    return { ...l, r, pct: r && r.total ? Math.round((r.correct / r.total) * 100) : null };
  });
  const ready = rows.filter((x) => x.pct !== null && x.r!.total >= 3 && x.pct >= READY_PCT);
  const firstToLearn = rows.find((x) => !ready.includes(x));

  const totalC = Object.values(result.raw).reduce((n, r) => n + r.correct, 0);
  const totalT = Object.values(result.raw).reduce((n, r) => n + r.total, 0);
  const overallPct = totalT ? Math.round((totalC / totalT) * 100) : 0;
  const level = overallPct >= 75 ? "Khá tốt — bạn có thể bỏ qua nhiều bài cơ bản" : overallPct >= 45 ? "Trung bình — nên học theo lộ trình, tập trung các điểm còn yếu" : "Mới bắt đầu — nên học tuần tự từ bài đầu tiên";

  function skip() {
    if (!window.confirm(`Đánh dấu ${ready.length} bài đã vững là hoàn thành (mở khóa bài tiếp theo)?`)) return;
    for (const l of ready)
      updateLesson(courseId, l.id, (p) => ({ ...p, bestScore: Math.max(p.bestScore ?? 0, l.pct ?? 0), steps: { theory: true, exercises: true, apply: true, summary: true } }));
  }

  const SECTION_LABEL: Record<string, string> = { grammar: "Ngữ pháp & từ vựng", reading: "Đọc", listening: "Nghe" };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-white shadow-lg">
            <GraduationCap size={26} />
            <span className="text-xl font-bold">{overallPct}%</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">Kiểm tra đầu vào · {new Date(attempt.startedAt).toLocaleString("vi-VN")}</p>
            <p className="text-xl font-bold">{level}</p>
            <p className="text-xs text-warn">Bài test ngắn — chỉ là ước lượng ban đầu, không phải điểm thi.</p>
          </div>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {Object.entries(result.raw).map(([id, r]) => {
            const pct = Math.round((r.correct / r.total) * 100);
            return (
              <li key={id} className="rounded-xl bg-accent-soft/50 p-3 text-center">
                <p className="text-sm text-muted">{SECTION_LABEL[id] ?? id}</p>
                <p className="text-2xl font-bold">{pct}%</p>
                <p className="text-[11px] text-muted">
                  {r.correct}/{r.total} câu
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-bold">Gợi ý lộ trình</h2>
        {firstToLearn && (
          <p className="mt-1">
            Nên bắt đầu từ: <Link href={`/${course}/learn/${firstToLearn.id}`} className="font-semibold text-accent hover:underline">{firstToLearn.title}</Link>
          </p>
        )}
        <ul className="mt-3 space-y-2">
          {rows.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-2 rounded-xl bg-accent-soft/40 px-3 py-2 text-sm">
              <span>{l.title}</span>
              {l.pct === null ? (
                <span className="text-muted">chưa kiểm tra</span>
              ) : ready.includes(l) ? (
                <span className="inline-flex items-center gap-1 font-semibold text-success">
                  <CheckCircle2 size={16} /> Đã vững ({l.pct}%) — có thể bỏ qua
                </span>
              ) : (
                <span className="font-semibold text-warn">Nên học ({l.pct}%)</span>
              )}
            </li>
          ))}
        </ul>
        {ready.length > 0 && (
          <button type="button" onClick={skip} className="mt-4 rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
            Đánh dấu {ready.length} bài đã vững là hoàn thành
          </button>
        )}
        <p className="mt-2 text-xs text-muted">Kết quả cũng đã được ghi vào Sổ tay ngữ pháp & Sổ lỗi sai.</p>
      </section>
    </div>
  );
}
