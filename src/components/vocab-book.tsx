"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import type { BankVocab } from "@/lib/content/load";
import { memoryLevel } from "@/lib/srs";
import { addVocabCards } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";
import { SpeakButton } from "./speak-button";

const LEVEL = {
  none: { label: "Chưa thêm", cls: "bg-background text-muted ring-1 ring-border" },
  new: { label: "Chờ học", cls: "bg-accent-soft text-accent" },
  learning: { label: "Đang học", cls: "bg-warn-soft text-warn" },
  known: { label: "Đang nhớ", cls: "bg-success-soft text-success" },
  mastered: { label: "Đã thuộc", cls: "bg-success text-white" },
} as const;

type Level = keyof typeof LEVEL;

/** Số từ hiện mỗi lượt (cả khóa có hàng trăm từ). */
const PAGE = 40;

export function VocabBook({ vocab, lessons }: { vocab: BankVocab[]; lessons: { id: string; title: string }[] }) {
  const { courseId, lang } = useLesson();
  const data = useCourseData(courseId);
  const [q, setQ] = useState("");
  const [lesson, setLesson] = useState("");
  const [level, setLevel] = useState<Level | "">("");
  const [limit, setLimit] = useState(PAGE);

  const levelOf = (v: BankVocab): Level => memoryLevel(data?.cards[`v:${v.id}`]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return vocab.filter(
      (v) =>
        (!lesson || v.lessonId === lesson) &&
        (!term || [v.word, v.meaning, v.pinyin ?? "", v.hanViet ?? ""].some((s) => s.toLowerCase().includes(term))),
    );
  }, [vocab, q, lesson]);

  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  const shown = level ? list.filter((v) => levelOf(v) === level) : list;
  const counts = Object.fromEntries((Object.keys(LEVEL) as Level[]).map((k) => [k, vocab.filter((v) => levelOf(v) === k).length])) as Record<Level, number>;
  const notAdded = list.filter((v) => levelOf(v) === "none");

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-5 gap-1.5 text-center">
        {(Object.keys(LEVEL) as Level[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setLevel(level === k ? "" : k)}
            aria-pressed={level === k}
            className={`rounded-2xl border-2 bg-card px-1 py-2 shadow-sm ${level === k ? "border-accent" : "border-transparent"}`}
          >
            <p className="text-xl font-bold">{counts[k]}</p>
            <p className="text-[11px] text-muted">{LEVEL[k].label}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex basis-full items-center gap-1 sm:basis-0 sm:flex-1 rounded-full border border-border bg-card px-3 py-1.5">
          <Search size={16} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={lang === "zh" ? "Tìm chữ Hán, pinyin, nghĩa…" : "Tìm từ hoặc nghĩa…"}
            aria-label="Tìm từ"
            className="w-full bg-transparent outline-none"
          />
        </label>
        <select value={lesson} onChange={(e) => setLesson(e.target.value)} aria-label="Lọc theo bài" className="rounded-full border border-border bg-card px-3 py-1.5 text-sm">
          <option value="">Mọi bài</option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        {notAdded.length > 0 && (
          <button
            type="button"
            onClick={() => addVocabCards(courseId, notAdded.map((v) => ({ vocabId: v.id, lessonId: v.lessonId })))}
            className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground"
          >
            <Plus size={16} /> Thêm {notAdded.length} từ vào flashcard
          </button>
        )}
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {shown.slice(0, limit).map((v) => {
          const lv = levelOf(v);
          return (
            <li key={v.id} className="flex items-start gap-2 rounded-xl border border-border bg-card p-3 shadow-sm">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <span lang={lang} className={`font-semibold ${lang === "zh" ? "zh" : "text-lg"}`}>
                    {v.word}
                  </span>
                  <span className="text-xs text-muted">{[v.pinyin ?? v.ipa, v.hanViet].filter(Boolean).join(" · ")}</span>
                </div>
                <p className="text-accent">{v.meaning}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${LEVEL[lv].cls}`}>{LEVEL[lv].label}</span>
                  {v.lessonTitle}
                </p>
              </div>
              <div className="flex flex-col items-center gap-1">
                <SpeakButton text={v.word} lang={lang} />
                {lv === "none" ? (
                  <button
                    type="button"
                    onClick={() => addVocabCards(courseId, [{ vocabId: v.id, lessonId: v.lessonId }])}
                    aria-label={`Thêm ${v.word} vào flashcard`}
                    title="Thêm vào flashcard"
                    className="rounded-full p-1.5 text-accent hover:bg-accent-soft"
                  >
                    <Plus size={18} />
                  </button>
                ) : (
                  <span title="Đã có trong flashcard" className="p-1.5 text-success">
                    <Check size={18} />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length > limit && (
        <button type="button" onClick={() => setLimit(limit + PAGE)} className="self-center rounded-full border-2 border-accent px-5 py-2 font-semibold text-accent">
          Xem thêm {Math.min(PAGE, shown.length - limit)} từ (còn {shown.length - limit})
        </button>
      )}
      {shown.length === 0 && <p className="text-muted">Không có từ nào khớp.</p>}
    </div>
  );
}
