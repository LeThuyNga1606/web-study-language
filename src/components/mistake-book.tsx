"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { theoryHref } from "@/lib/theory-href";
import { BookOpen, CheckCircle2, Dumbbell } from "lucide-react";
import type { BankQuestion } from "@/lib/content/load";
import { questionForId, questionsForTags } from "@/lib/bank";
import type { GradableQuestion } from "@/lib/grading/objective";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";
import { PracticeSession } from "./practice-session";
import { stripMarkup } from "./rich-text";

type Filter = "open" | "resolved" | "all";

const SKILL_LABEL: Record<string, string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  reading: "Đọc",
  listening: "Nghe",
  writing: "Viết",
  speaking: "Nói",
};

export function MistakeBook({
  questions,
  parentOf,
  lessons,
}: {
  questions: BankQuestion[];
  parentOf: Record<string, string>;
  lessons: { id: string; title: string }[];
}) {
  const { courseId, course, theory, lang } = useLesson();
  const data = useCourseData(courseId);
  const [filter, setFilter] = useState<Filter>("open");
  const [lesson, setLesson] = useState("");
  const [tag, setTag] = useState("");
  const [practice, setPractice] = useState<{ title: string; questions: GradableQuestion[] } | null>(null);

  const all = useMemo(() => Object.values(data?.mistakes ?? {}).sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt)), [data]);
  const open = all.filter((m) => !m.resolved);

  const weakTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of open) for (const t of new Set(m.tags)) counts.set(t, (counts.get(t) ?? 0) + m.count);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [open]);

  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  const shown = all.filter(
    (m) =>
      (filter === "all" || (filter === "open" ? !m.resolved : m.resolved)) &&
      (!lesson || m.lessonId === lesson) &&
      (!tag || m.tags.includes(tag)),
  );
  const maxCount = weakTags[0]?.[1] ?? 1;

  function startWeakPractice() {
    // Ưu tiên chính các câu đã sai (chưa khắc phục), bổ sung câu khác cùng điểm yếu, tối đa 15 câu.
    const picked: GradableQuestion[] = [];
    const seen = new Set<string>();
    const push = (q: GradableQuestion | null) => {
      if (q && !seen.has(q.id) && picked.length < 15) {
        seen.add(q.id);
        picked.push(q);
      }
    };
    for (const m of open) push(questionForId(m.questionId, questions, parentOf));
    for (const q of questionsForTags(
      weakTags.slice(0, 3).map(([t]) => t),
      questions,
      parentOf,
      30,
    ))
      push(q);
    setPractice({ title: "Luyện lại điểm yếu", questions: picked });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="flex flex-col gap-4">
      {practice && <PracticeSession title={practice.title} questions={practice.questions} onClose={() => setPractice(null)} />}

      <div className="grid grid-cols-3 gap-2 text-center">
        <Box label="Chưa khắc phục" value={open.length} tone="text-danger" />
        <Box label="Đã khắc phục" value={all.length - open.length} tone="text-success" />
        <Box label="Điểm lý thuyết yếu" value={weakTags.length} tone="text-warn" />
      </div>

      {all.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-muted shadow-sm">
          <CheckCircle2 className="mx-auto text-success" size={40} />
          <p className="mt-2">Chưa có lỗi sai nào. Câu làm sai ở bài tập, kiểm tra nhanh hay ôn tập sẽ tự xuất hiện ở đây.</p>
        </div>
      ) : (
        <>
          {weakTags.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Điểm yếu nhất</h2>
                <button
                  type="button"
                  onClick={startWeakPractice}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-linear-to-r from-accent to-accent-2 px-4 py-2 font-semibold text-white shadow"
                >
                  <Dumbbell size={18} /> Luyện lại điểm yếu
                </button>
              </div>
              <ul className="mt-3 flex flex-col gap-2">
                {weakTags.slice(0, 6).map(([t, n]) => {
                  const e = theory[t];
                  return (
                    <li key={t} className="text-sm">
                      <div className="flex items-center justify-between gap-2">
                        {e ? (
                          <Link href={theoryHref(course, e)} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                            <BookOpen size={14} /> {e.title}
                          </Link>
                        ) : (
                          <span>{t}</span>
                        )}
                        <span className="text-muted">{n} lỗi</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-danger-soft">
                        <div className="h-full rounded-full bg-danger" style={{ width: `${(n / maxCount) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap gap-2">
              {(["open", "resolved", "all"] as Filter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${filter === f ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"}`}
                >
                  {f === "open" ? "Chưa khắc phục" : f === "resolved" ? "Đã khắc phục" : "Tất cả"}
                </button>
              ))}
              <select
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
                aria-label="Lọc theo bài"
                className="rounded-full border border-border bg-card px-3 py-1 text-sm"
              >
                <option value="">Mọi bài</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                aria-label="Lọc theo điểm lý thuyết"
                className="max-w-56 rounded-full border border-border bg-card px-3 py-1 text-sm"
              >
                <option value="">Mọi điểm lý thuyết</option>
                {weakTags.map(([t]) => (
                  <option key={t} value={t}>
                    {theory[t]?.title ?? t}
                  </option>
                ))}
              </select>
            </div>

            <ul className="mt-4 flex flex-col gap-2">
              {shown.length === 0 && <li className="text-muted">Không có câu nào khớp bộ lọc.</li>}
              {shown.map((m) => {
                const q = questionForId(m.questionId, questions, parentOf);
                const text = stripMarkup(
                  q && "prompt" in q ? q.prompt : q?.type === "true_false" ? q.statement : q?.type === "reorder" ? q.tokens.join(" / ") : m.questionId,
                );
                return (
                  <li key={m.questionId} className={`rounded-xl px-4 py-3 ${m.resolved ? "bg-success-soft/60" : "bg-danger-soft/50"}`}>
                    <p lang={lang} className={lang === "zh" ? "zh" : ""}>
                      {text.length > 160 ? `${text.slice(0, 157)}…` : text}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      <span>Sai {m.count} lần</span>
                      {m.skill && <span>{SKILL_LABEL[m.skill] ?? m.skill}</span>}
                      <span>{lessons.find((l) => l.id === m.lessonId)?.title}</span>
                      {m.resolved ? (
                        <span className="font-semibold text-success">✓ đã khắc phục</span>
                      ) : (
                        m.correctStreak > 0 && <span className="text-success">đúng {m.correctStreak}/2 lần</span>
                      )}
                      {q && (
                        <button
                          type="button"
                          onClick={() => {
                            setPractice({ title: "Làm lại câu này", questions: [q] });
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="font-semibold text-accent hover:underline"
                        >
                          Làm lại
                        </button>
                      )}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function Box({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-2 py-3 shadow-sm">
      <p className={`text-2xl font-bold ${tone}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}
