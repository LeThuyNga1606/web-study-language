"use client";

import { useState } from "react";
import type { MockSection } from "@/lib/content/load";
import { useLesson } from "../lesson-context";

type Props = {
  section: MockSection;
  answers: Record<string, unknown>;
  onAnswer: (taskId: string, text: string) => void;
  onFinish: () => void;
};

const count = (t: string, zh: boolean) => (zh ? (t.match(/\p{Script=Han}/gu) ?? []).length : t.trim() ? t.trim().split(/\s+/).length : 0);

/** Phần Viết: mỗi bài một tab, có đếm từ; không có gợi ý, không dàn ý — như phòng thi. */
export function WritingRunner({ section, answers, onAnswer, onFinish }: Props) {
  const { lang } = useLesson();
  const zh = lang === "zh";
  const tasks = section.parts.flatMap((p) =>
    p.questions.flatMap((q) => (q.type === "letter" || q.type === "essay" || q.type === "short_writing" || q.type === "sentence_with_word" ? [{ part: p, q }] : [])),
  );
  const [tab, setTab] = useState(0);
  // Giữ nội dung đang gõ trong state (ghi vào kho theo lô trong useBufferedAnswers)
  const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(tasks.map((t) => [t.q.id, String(answers[t.q.id] ?? "")])));
  const cur = tasks[tab];
  const sentence = cur.q.type === "sentence_with_word" ? cur.q : null;
  const min = cur.q.type === "sentence_with_word" ? 0 : cur.q.type === "short_writing" ? (cur.q.minChars ?? cur.q.minWords ?? 0) : cur.q.minWords;
  const n = count(texts[cur.q.id] ?? "", zh);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tasks.map((t, i) => (
          <button
            key={t.q.id}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === i ? "bg-accent text-accent-foreground" : "bg-card text-accent ring-1 ring-border"}`}
          >
            {zh ? `第${i + 1}题` : t.part.name} <span className="opacity-70">({count(texts[t.q.id] ?? "", zh)} {zh ? "chữ" : "từ"})</span>
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        {sentence ? (
          <>
            <p lang="zh" className="zh text-sm font-semibold text-muted">看图，用词造句。</p>
            {sentence.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/${sentence.image}`} alt="Tranh đề bài" className="mx-auto mt-2 w-full max-w-sm rounded-xl border border-border bg-white" />
            )}
            <p lang="zh" className="zh mt-3 text-center text-2xl font-bold text-accent">{sentence.word}</p>
          </>
        ) : (
          <>
            <p lang={lang} className="whitespace-pre-line rounded-xl border-l-4 border-accent bg-accent-soft/50 p-4">
              {"prompt" in cur.q ? cur.q.prompt : ""}
            </p>
            <p className="mt-2 text-sm text-muted">
              Yêu cầu: tối thiểu {min} {zh ? "chữ" : "từ"}
              {cur.q.type === "letter" ? ` · ${cur.q.register === "formal" ? "giọng trang trọng" : "giọng thân mật"}` : ""}.
              {!zh && cur.part.id === "W1" && " Gợi ý thời gian: ~20 phút."}
              {!zh && cur.part.id === "W2" && " Gợi ý thời gian: ~40 phút (bài này tính điểm gấp đôi)."}
            </p>
          </>
        )}
        <textarea
          value={texts[cur.q.id] ?? ""}
          onChange={(e) => {
            setTexts((s) => ({ ...s, [cur.q.id]: e.target.value }));
            onAnswer(cur.q.id, e.target.value);
          }}
          rows={sentence ? 3 : 16}
          lang={lang}
          aria-label="Bài viết"
          className={`mt-3 w-full rounded-xl border-2 border-border bg-card p-3 leading-relaxed outline-none focus:border-accent ${zh ? "zh" : ""}`}
        />
        <p className={`mt-1 text-sm ${(sentence ? (texts[cur.q.id] ?? "").includes(sentence.word) : n >= (min ?? 0)) ? "font-semibold text-success" : "text-muted"}`}>
          {sentence ? ((texts[cur.q.id] ?? "").includes(sentence.word) ? `✓ Đã dùng từ ${sentence.word}` : `Câu phải có từ ${sentence.word}`) : `${n}/${min} ${zh ? "chữ" : "từ"}`}
        </p>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const short = tasks.filter((t) => count(texts[t.q.id] ?? "", zh) < (t.q.type === "sentence_with_word" ? 3 : 10)).length;
            if (short > 0 && !window.confirm(`${short} bài gần như chưa viết. Nộp phần Viết?`)) return;
            onFinish();
          }}
          className="rounded-xl bg-success px-5 py-2.5 font-semibold text-white"
        >
          Nộp phần Viết
        </button>
      </div>
    </div>
  );
}
