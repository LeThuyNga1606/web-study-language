"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import type { MockSection } from "@/lib/content/load";
import { isAnswered, isGradable, type GradableQuestion, type Response } from "@/lib/grading/objective";
import { QuestionCard } from "../questions/question-card";

type Props = {
  section: MockSection;
  answers: Record<string, unknown>;
  onAnswer: (questionId: string, value: Response) => void;
  onFinish: () => void;
};

/**
 * Phần làm bài kiểu trắc nghiệm có bảng điều hướng (Đọc, Ngữ pháp & từ vựng của bài đầu vào):
 * mỗi bài đọc / nhóm là một tab; được quay lại tự do trong phần; đánh dấu câu cần xem lại; chưa hiện đáp án.
 */
export function QuestionsRunner({ section, answers, onAnswer, onFinish }: Props) {
  const [tab, setTab] = useState(0);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const parts = section.parts;
  const part = parts[tab];
  const qs = part.questions.filter(isGradable) as GradableQuestion[];

  const unanswered = parts.flatMap((p) => p.questions.filter(isGradable)).filter((q) => !isAnswered(q, answers[q.id] as Response | undefined)).length;

  return (
    <div className="space-y-4">
      {parts.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist">
          {parts.map((p, i) => {
            const all = p.questions.filter(isGradable);
            const done = all.filter((q) => isAnswered(q, answers[q.id] as Response | undefined)).length;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === i ? "bg-accent text-accent-foreground" : "bg-card text-accent ring-1 ring-border"}`}
              >
                {p.name} <span className="opacity-70">({done}/{all.length})</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-4">
        {qs.map((q, i) => (
          <div key={q.id} className="relative">
            <QuestionCard
              q={q}
              index={q.type === "reading_passage" || q.type === "listening_group" ? undefined : i + 1}
              value={answers[q.id] as Response | undefined}
              onChange={(v) => onAnswer(q.id, v)}
              revealed={false}
              examMode
            />
            <button
              type="button"
              onClick={() => setFlags((f) => (f.has(q.id) ? new Set([...f].filter((x) => x !== q.id)) : new Set(f).add(q.id)))}
              aria-pressed={flags.has(q.id)}
              title="Đánh dấu xem lại"
              className={`absolute right-3 top-3 rounded-full p-1.5 ${flags.has(q.id) ? "bg-warn text-white" : "text-muted hover:bg-accent-soft"}`}
            >
              <Flag size={16} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-sm">
          {unanswered === 0 ? <span className="font-semibold text-success">Đã trả lời hết các câu.</span> : <>Còn <strong>{unanswered}</strong> câu chưa trả lời.</>}
          {flags.size > 0 && <span className="ml-2 text-warn">{flags.size} câu đánh dấu xem lại</span>}
        </p>
        <div className="flex gap-2">
          {tab > 0 && (
            <button type="button" onClick={() => setTab(tab - 1)} className="rounded-xl border-2 border-border px-4 py-2 font-semibold">
              ← Bài trước
            </button>
          )}
          {tab + 1 < parts.length && (
            <button type="button" onClick={() => setTab(tab + 1)} className="rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
              Bài sau →
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (unanswered > 0 && !window.confirm(`Còn ${unanswered} câu chưa trả lời. Nộp phần này?`)) return;
              onFinish();
            }}
            className="rounded-xl bg-success px-4 py-2 font-semibold text-white"
          >
            Nộp phần {section.nameVi}
          </button>
        </div>
      </div>
    </div>
  );
}
