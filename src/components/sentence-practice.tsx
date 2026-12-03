"use client";

import { useState } from "react";
import type { Question } from "@/schemas/question";
import { sentenceRequest } from "@/lib/ai/sentence";
import { updateLesson, useLessonProgress, writingsFor } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";
import { RichText } from "./rich-text";
import { AiGradePanel } from "./writing-feedback";

export type SentenceTask = Extract<Question, { type: "sentence_with_word" }>;

/** HSK 4 写作第一部分 — 看图，用词造句: nhìn tranh, dùng từ cho sẵn đặt một câu. */
export function SentencePractice({ tasks, examPart }: { tasks: SentenceTask[]; examPart: string }) {
  const { courseId } = useLesson();
  const data = useCourseData(courseId);
  const [index, setIndex] = useState(0);
  const store = `practice:${examPart}`;
  const progress = useLessonProgress(courseId, store);
  const task = tasks[index];
  const text = progress?.drafts?.[task.id] ?? "";
  const [showSample, setShowSample] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn câu">
        {tasks.map((t, i) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={i === index}
            onClick={() => {
              setIndex(i);
              setShowSample(false);
            }}
            className={`h-10 min-w-10 rounded-full border-2 px-3 text-sm font-semibold ${i === index ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card"}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        {task.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/${task.image}`} alt={task.imageAlt ?? "Tranh"} className="mx-auto w-full max-w-sm rounded-xl border border-border bg-white" />
        )}
        {!task.image && task.imageAlt && (
          <p className="rounded-xl bg-accent-soft/50 p-3 text-sm">
            Tình huống: <span lang="zh">{task.imageAlt}</span>
          </p>
        )}
        <p lang="zh" className="zh mt-3 text-center text-2xl font-bold text-accent">
          {task.word}
        </p>
        <textarea
          lang="zh"
          rows={2}
          aria-label="Câu của bạn"
          value={text}
          onChange={(e) => updateLesson(courseId, store, (p) => ({ ...p, drafts: { ...p.drafts, [task.id]: e.target.value } }))}
          placeholder="Viết một câu có dùng từ trên…"
          className="zh mt-3 w-full rounded-xl border-2 border-border bg-card p-3 outline-none focus:border-accent"
        />
        <p className={`mt-1 text-sm ${text.includes(task.word) ? "font-semibold text-success" : "text-muted"}`}>
          {text.includes(task.word) ? `✓ Đã dùng từ ${task.word}` : `Câu phải có từ ${task.word}`}
        </p>
        <button type="button" onClick={() => setShowSample((v) => !v)} className="mt-2 font-semibold text-accent hover:underline">
          {showSample ? "Ẩn câu mẫu" : "Xem câu mẫu"}
        </button>
        {showSample && (
          <div className="mt-2 rounded-xl bg-success-soft/40 p-4">
            {task.sampleAnswers.map((s) => (
              <p key={s} lang="zh" className="zh">
                {s}
              </p>
            ))}
            <p className="mt-2 text-sm">
              <RichText text={task.explanation} />
            </p>
          </div>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <AiGradePanel
          key={task.id}
          taskId={task.id}
          source="practice"
          examPart={examPart}
          text={text}
          latest={writingsFor(data, task.id)[0]?.feedback}
          minRequired={2}
          request={sentenceRequest(task)}
        />
      </section>
    </div>
  );
}
