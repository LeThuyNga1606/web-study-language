"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown } from "lucide-react";
import { SPEAKING_LABEL, type ShadowFeedback, type SpeakingFeedback } from "@/lib/ai/speaking";
import { theoryHref } from "@/lib/theory-href";
import { useLesson } from "../lesson-context";
import { RichText } from "../rich-text";

const tone = (s: number) => (s >= 8 ? "text-success" : s >= 6 ? "text-accent" : s >= 4 ? "text-warn" : "text-danger");
const bar = (s: number) => (s >= 8 ? "bg-success" : s >= 6 ? "bg-accent" : s >= 4 ? "bg-warn" : "bg-danger");

/** Kết quả AI chấm bài Nói (theo đề thi). */
export function SpeakingFeedbackView({ feedback }: { feedback: SpeakingFeedback }) {
  const { course, theory, lang } = useLesson();
  const [showBetter, setShowBetter] = useState(false);
  const zh = lang === "zh" ? "zh" : "";
  return (
    <section className="mt-4 space-y-5 rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-accent-soft">
          <span className={`text-3xl font-bold ${tone(feedback.overall)}`}>{feedback.overall}</span>
          <span className="text-[11px] text-muted">/ 10</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">Kết quả chấm bài nói</p>
          <p className="text-sm text-muted">
            Gemini ({feedback.model}) · {new Date(feedback.gradedAt).toLocaleString("vi-VN")}
          </p>
          <p className="text-xs text-warn">Điểm do AI ước tính — dùng để tham khảo.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {feedback.criteria.map((c) => (
          <div key={c.key} className="rounded-xl bg-accent-soft/40 p-3">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>{SPEAKING_LABEL[c.key]}</span>
              <span className={tone(c.score)}>{c.score}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-card">
              <div className={`h-full rounded-full ${bar(c.score)}`} style={{ width: `${c.score * 10}%` }} />
            </div>
            <p className="mt-2 text-sm">
              <RichText text={c.comment} />
            </p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="font-semibold">Những gì bạn đã nói (AI nghe được)</h3>
        <ol className="mt-2 space-y-2.5">
          {feedback.segments.map((s, i) => (
            <li key={i} className="rounded-xl bg-accent-soft/30 p-3 text-sm">
              <p className="font-medium text-muted">{s.question}</p>
              <p lang={lang} className={`mt-1 italic ${zh}`}>
                “{s.transcript}”
              </p>
              {s.comment && (
                <p className="mt-1">
                  <RichText text={s.comment} />
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>

      {feedback.pronunciation.length > 0 && (
        <div>
          <h3 className="font-semibold">Phát âm cần sửa</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {feedback.pronunciation.map((p, i) => (
              <li key={i} className="rounded-xl bg-warn-soft/50 p-3 text-sm">
                <p lang={lang} className={`font-semibold ${zh}`}>
                  {p.word}
                </p>
                <p>{p.issue}</p>
                <p className="text-success">→ {p.tip}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.errors.length > 0 && (
        <div>
          <h3 className="font-semibold">Lỗi ngữ pháp & từ vựng</h3>
          <ul className="mt-2 space-y-2.5">
            {feedback.errors.map((e, i) => {
              const t = e.theoryTag ? theory[e.theoryTag] : undefined;
              return (
                <li key={i} className="space-y-1 rounded-xl bg-danger-soft/40 p-3 text-sm">
                  <p lang={lang} className={zh}>
                    <span className="text-danger">✗ {e.quote}</span>
                  </p>
                  <p lang={lang} className={zh}>
                    <span className="font-medium text-success">✓ {e.fix}</span>
                  </p>
                  <p className="text-muted">
                    <RichText text={e.explain} />
                  </p>
                  {t && (
                    <Link href={theoryHref(course, t)} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                      <BookOpen size={14} /> Xem lại: {t.title}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {feedback.strengths.length > 0 && (
          <div>
            <h3 className="font-semibold text-success">Điểm mạnh</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {feedback.strengths.map((s, i) => (
                <li key={i}>
                  <RichText text={s} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {feedback.nextSteps.length > 0 && (
          <div>
            <h3 className="font-semibold text-accent">Nên luyện tiếp</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {feedback.nextSteps.map((s, i) => (
                <li key={i}>
                  <RichText text={s} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {feedback.improvedAnswer && (
        <div>
          <button type="button" onClick={() => setShowBetter((v) => !v)} className="inline-flex items-center gap-1 font-semibold text-accent">
            <ChevronDown size={18} className={showBetter ? "rotate-180 transition" : "transition"} /> Câu trả lời của bạn được nâng cấp
          </button>
          {showBetter && (
            <p lang={lang} className={`mt-2 whitespace-pre-line rounded-xl bg-success-soft/50 p-4 leading-relaxed ${zh}`}>
              {feedback.improvedAnswer}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/** Kết quả AI chấm shadowing: từng từ đúng / sai / thiếu / thừa. */
export function ShadowFeedbackView({ feedback }: { feedback: ShadowFeedback }) {
  const { lang } = useLesson();
  const zh = lang === "zh" ? "zh" : "";
  const style = {
    ok: "bg-success-soft text-success",
    mispronounced: "bg-warn-soft text-warn underline decoration-wavy",
    missing: "bg-danger-soft text-danger line-through",
    extra: "bg-accent-soft text-muted italic",
  } as const;
  const issues = feedback.words.filter((w) => w.status !== "ok");
  return (
    <div className="mt-3 space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Chấm phát âm (AI)</p>
        <span className={`text-2xl font-bold ${feedback.accuracy >= 85 ? "text-success" : feedback.accuracy >= 65 ? "text-accent" : "text-warn"}`}>
          {feedback.accuracy}%
        </span>
      </div>
      <p lang={lang} className={`flex flex-wrap gap-1.5 ${zh}`}>
        {feedback.words.map((w, i) => (
          <span key={i} title={w.note} className={`rounded-md px-1.5 py-0.5 ${style[w.status]}`}>
            {w.text}
          </span>
        ))}
      </p>
      {issues.length > 0 && (
        <ul className="space-y-1 text-sm">
          {issues.map((w, i) => (
            <li key={i}>
              <strong lang={lang} className={`font-semibold ${zh}`}>
                {w.text}
              </strong>{" "}
              <span className="text-muted">({w.status === "mispronounced" ? "đọc chưa đúng" : w.status === "missing" ? "bỏ sót" : "thừa"})</span>: {w.note}
            </li>
          ))}
        </ul>
      )}
      {feedback.tips.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-sm text-accent">
          {feedback.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">AI nghe được: “{feedback.transcript}”</p>
    </div>
  );
}
