"use client";

import { useEffect, useMemo, useState } from "react";
import { refreshNow, useNow } from "@/lib/use-now";
import Link from "next/link";
import { CheckCircle2, Clock, Layers } from "lucide-react";
import type { BankQuestion, BankVocab } from "@/lib/content/load";
import { grade, partResults, type Response } from "@/lib/grading/objective";
import { questionForId } from "@/lib/bank";
import { buildQueue, formatInterval, previewIntervals, Rating, type Grade } from "@/lib/srs";
import { newCardsLeftToday, recordAnswers, reviewCard } from "@/lib/store/actions";
import { todayKey, useCourseData } from "@/lib/store/store";
import type { CardRecord } from "@/lib/store/types";
import { useLesson } from "./lesson-context";
import { QuestionCard } from "./questions/question-card";
import { SpeakButton } from "./speak-button";

const GRADES: { g: Grade; label: string; key: string; tone: string }[] = [
  { g: Rating.Again, label: "Quên", key: "1", tone: "bg-danger text-white" },
  { g: Rating.Hard, label: "Khó", key: "2", tone: "bg-warn text-white" },
  { g: Rating.Good, label: "Được", key: "3", tone: "bg-success text-white" },
  { g: Rating.Easy, label: "Dễ", key: "4", tone: "bg-accent text-accent-foreground" },
];

export function ReviewSession({ vocab, questions, parentOf }: { vocab: BankVocab[]; questions: BankQuestion[]; parentOf: Record<string, string> }) {
  const { courseId, course, lang } = useLesson();
  const data = useCourseData(courseId);
  const now = useNow();
  const [shown, setShown] = useState(false);
  const [answer, setAnswer] = useState<Response | undefined>(undefined);
  const [checked, setChecked] = useState(false);

  const vocabById = useMemo(() => new Map(vocab.map((v) => [v.id, v])), [vocab]);

  const state = useMemo(() => {
    if (!data || !now) return null;
    const cards = Object.values(data.cards).filter((c) =>
      c.kind === "vocab" ? vocabById.has(c.refId) : !!questionForId(c.refId, questions, parentOf),
    );
    const q = buildQueue(cards, newCardsLeftToday(data), now);
    const upcoming = cards
      .filter((c) => c.fsrs.state !== 0 && !q.due.includes(c))
      .map((c) => new Date(c.fsrs.due).getTime() - now.getTime())
      .filter((ms) => ms > 0 && ms < 60 * 60 * 1000)
      .sort((a, b) => a - b);
    return { ...q, total: cards.length, upcoming, reviewedToday: data.studyLog[todayKey(now)]?.reviews ?? 0 };
  }, [data, now, vocabById, questions, parentOf]);

  const card: CardRecord | undefined = state?.queue[0];
  const mistakeQ = card?.kind === "mistake" ? questionForId(card.refId, questions, parentOf) : null;
  const revealed = card?.kind === "mistake" ? checked : shown;

  function rate(g: Grade) {
    if (!card) return;
    reviewCard(courseId, card.id, g);
    setShown(false);
    setChecked(false);
    setAnswer(undefined);
    refreshNow();
  }

  // Phím tắt: Space = hiện đáp án, 1–4 = đánh giá
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!card || (e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === " " && card.kind === "vocab" && !shown) {
        e.preventDefault();
        setShown(true);
      } else if (revealed) {
        const hit = GRADES.find((x) => x.key === e.key);
        if (hit) rate(hit.g);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!state || !now) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="Đến hạn" value={state.due.length} tone="text-danger" />
        <Stat label="Thẻ mới hôm nay" value={state.fresh.length} tone="text-accent" />
        <Stat label="Đã ôn hôm nay" value={state.reviewedToday} tone="text-success" />
      </div>

      {!card ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          {state.total === 0 ? (
            <>
              <Layers className="mx-auto text-accent" size={40} />
              <p className="mt-2 text-lg font-semibold">Chưa có thẻ nào</p>
              <p className="mt-1 text-muted">
                Thẻ từ vựng được thêm khi bạn học xong phần lý thuyết của một bài, hoặc thêm thủ công ở mục Từ vựng. Câu làm sai cũng tự thành thẻ.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Link href={`/${course}/learn`} className="rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
                  Đi học bài
                </Link>
                <Link href={`/${course}/vocab`} className="rounded-xl border-2 border-accent px-4 py-2 font-semibold text-accent">
                  Mở Từ vựng
                </Link>
              </div>
            </>
          ) : (
            <>
              <CheckCircle2 className="mx-auto text-success" size={44} />
              <p className="mt-2 text-lg font-semibold">Xong phần ôn hôm nay! 🎉</p>
              {state.upcoming.length > 0 ? (
                <p className="mt-1 inline-flex items-center gap-1 text-muted">
                  <Clock size={16} /> {state.upcoming.length} thẻ đang học sẽ đến hạn sau {formatInterval(state.upcoming[0])}.
                </p>
              ) : (
                <p className="mt-1 text-muted">Quay lại vào ngày mai để ôn tiếp.</p>
              )}
            </>
          )}
        </div>
      ) : (
        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-accent">
            {card.kind === "vocab" ? "Từ vựng" : "Câu từng làm sai — làm lại"}
            {card.fsrs.state === 0 && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 normal-case">mới</span>}
          </p>

          {card.kind === "vocab" ? (
            <VocabFace v={vocabById.get(card.refId)!} lang={lang} shown={shown} onShow={() => setShown(true)} />
          ) : (
            mistakeQ && (
              <QuestionCard
                key={card.id}
                q={mistakeQ}
                value={answer}
                onChange={setAnswer}
                revealed={checked}
                compact
                onCheck={() => {
                  setChecked(true);
                  recordAnswers(courseId, partResults(mistakeQ, answer), card.lessonId);
                }}
              />
            )
          )}

          {revealed && (
            <RateButtons
              card={card}
              now={now}
              suggestAgain={card.kind === "mistake" && !!mistakeQ && !grade(mistakeQ, answer).correct}
              onRate={rate}
            />
          )}
        </article>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-2 py-3 shadow-sm">
      <p className={`text-2xl font-bold ${tone}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function VocabFace({ v, lang, shown, onShow }: { v: BankVocab; lang: "en" | "zh"; shown: boolean; onShow: () => void }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1">
        <span lang={lang} className={`font-bold ${lang === "zh" ? "zh text-5xl" : "text-3xl"}`}>
          {v.word}
        </span>
        <SpeakButton text={v.word} lang={lang} size={20} />
      </div>
      <p className="mt-1 text-xs text-muted">{v.lessonTitle}</p>
      {!shown ? (
        <button
          type="button"
          onClick={onShow}
          className="mt-6 w-full rounded-xl bg-linear-to-r from-accent to-accent-2 py-3 font-semibold text-white shadow"
        >
          Hiện đáp án <span className="hidden text-white/80 md:inline">(Space)</span>
        </button>
      ) : (
        <div className="mt-4 rounded-xl bg-accent-soft/60 p-4 text-left">
          <p className="text-sm text-accent">{[v.pinyin ?? v.ipa, v.hanViet && `Hán Việt: ${v.hanViet}`, v.pos].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-xl font-semibold">{v.meaning}</p>
          {v.example && (
            <p className="mt-2">
              <span lang={lang} className={lang === "zh" ? "zh" : "italic"}>
                {v.example}
              </span>
              {v.exampleTranslation && <span className="block text-sm text-muted">{v.exampleTranslation}</span>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function RateButtons({ card, now, suggestAgain, onRate }: { card: CardRecord; now: Date; suggestAgain: boolean; onRate: (g: Grade) => void }) {
  const preview = previewIntervals(card.fsrs, now);
  return (
    <div className="mt-5">
      <p className="mb-2 text-center text-sm text-muted">
        {suggestAgain ? "Bạn trả lời chưa đúng — nên chọn “Quên”." : "Bạn nhớ từ này thế nào?"}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {GRADES.map(({ g, label, key, tone }) => (
          <button
            key={g}
            type="button"
            onClick={() => onRate(g)}
            className={`flex flex-col items-center rounded-xl py-2 font-semibold shadow-sm transition hover:brightness-110 ${tone} ${
              suggestAgain && g === Rating.Again ? "ring-4 ring-danger/30" : ""
            }`}
          >
            {label}
            <span className="text-xs font-normal opacity-90">{preview[g]}</span>
            <span className="hidden text-[10px] opacity-70 md:block">phím {key}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
