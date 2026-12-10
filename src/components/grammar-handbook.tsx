"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, Dumbbell, Search } from "lucide-react";
import type { BankQuestion, BankTheory } from "@/lib/content/load";
import { mastery, masteryTone, questionsForTags } from "@/lib/bank";
import type { GradableQuestion } from "@/lib/grading/objective";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";
import { PracticeSession } from "./practice-session";
import { RichText } from "./rich-text";

const KIND_LABEL: Record<BankTheory["kind"], string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  skill: "Kỹ năng",
  strategy: "Chiến thuật",
  pronunciation: "Phát âm",
};

const TONE = {
  none: { bar: "bg-border", text: "text-muted", label: "Chưa có dữ liệu" },
  weak: { bar: "bg-danger", text: "text-danger", label: "Yếu" },
  mid: { bar: "bg-warn", text: "text-warn", label: "Khá" },
  good: { bar: "bg-success", text: "text-success", label: "Vững" },
};

export function GrammarHandbook({
  theory,
  questions,
  parentOf,
}: {
  theory: BankTheory[];
  questions: BankQuestion[];
  parentOf: Record<string, string>;
}) {
  const { courseId, course } = useLesson();
  const data = useCourseData(courseId);
  const [kind, setKind] = useState<BankTheory["kind"] | "all">("grammar");
  const [q, setQ] = useState("");
  const [practice, setPractice] = useState<{ title: string; questions: GradableQuestion[] } | null>(null);

  const kinds = useMemo(() => [...new Set(theory.map((t) => t.kind))], [theory]);

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = theory.filter(
      (t) => (kind === "all" || t.kind === kind) && (!term || `${t.title} ${t.summary}`.toLowerCase().includes(term)),
    );
    const map = new Map<string, BankTheory[]>();
    for (const t of list) {
      const g = t.group ?? KIND_LABEL[t.kind];
      map.set(g, [...(map.get(g) ?? []), t]);
    }
    return [...map.entries()];
  }, [theory, kind, q]);

  const stats = data?.theoryStats ?? {};
  const counted = theory.filter((t) => (kind === "all" || t.kind === kind));
  const tones = counted.map((t) => masteryTone(mastery(stats[t.id])));

  return (
    <div className="flex flex-col gap-4">
      {practice && <PracticeSession title={practice.title} questions={practice.questions} onClose={() => setPractice(null)} />}

      <div className="grid grid-cols-4 gap-2 text-center text-sm">
        {(["good", "mid", "weak", "none"] as const).map((k) => (
          <div key={k} className="rounded-2xl border border-border bg-card px-1 py-2 shadow-sm">
            <p className={`text-2xl font-bold ${TONE[k].text}`}>{data ? tones.filter((x) => x === k).length : "–"}</p>
            <p className="text-xs text-muted">{TONE[k].label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["all", ...kinds] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            aria-pressed={kind === k}
            className={`rounded-full px-3 py-1 text-sm font-medium ${kind === k ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"}`}
          >
            {k === "all" ? "Tất cả" : KIND_LABEL[k]}
          </button>
        ))}
        <label className="flex w-full items-center gap-1 sm:ml-auto sm:w-auto rounded-full border border-border bg-card px-3 py-1">
          <Search size={14} className="text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm…" aria-label="Tìm điểm lý thuyết" className="w-full bg-transparent text-sm outline-none sm:w-32" />
        </label>
      </div>

      {groups.length === 0 && <p className="text-muted">Không có mục nào.</p>}

      {groups.map(([group, items], g) => (
        <details key={`${group}-${kind}-${!!q}`} open={g === 0 || !!q} className="group rounded-2xl border border-border bg-card p-5 shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
            <h2 className="text-lg font-bold">
              {group} <span className="text-sm font-normal text-muted">({items.length})</span>
            </h2>
            <ChevronDown size={20} className="shrink-0 text-accent transition-transform group-open:rotate-180" />
          </summary>
          <ul className="mt-3 flex flex-col gap-3">
            {items.map((t) => {
              const st = stats[t.id];
              const m = mastery(st);
              const tone = TONE[masteryTone(m)];
              return (
                <li key={t.id} className="rounded-xl bg-accent-soft/40 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-xs text-muted">
                        {t.lessonTitle} · {t.questionCount} câu luyện
                      </p>
                    </div>
                    <span className={`text-sm font-bold ${tone.text}`}>{m === null ? "—" : `${m}%`}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-card">
                    <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${m ?? 0}%` }} />
                  </div>
                  <p className="mt-2 text-sm">
                    <RichText text={t.summary} />
                  </p>
                  <p className="mt-1 text-xs text-muted">{st ? `Đúng ${st.correct} · sai ${st.wrong}` : "Chưa làm câu nào"}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Link
                      href={`/${course}/learn/${t.lessonId}#${t.anchor}`}
                      className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm font-medium text-accent ring-1 ring-border hover:underline"
                    >
                      <BookOpen size={14} /> Xem lý thuyết
                    </Link>
                    {t.questionCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPractice({ title: `Luyện: ${t.title}`, questions: questionsForTags([t.id], questions, parentOf, 10) });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground"
                      >
                        <Dumbbell size={14} /> Luyện điểm này
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}
