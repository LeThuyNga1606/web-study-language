"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, ChevronDown, CircleAlert, CircleDashed, Loader2, Sparkles } from "lucide-react";
import { requestWritingGrade } from "@/lib/ai/client";
import { CRITERIA_LABEL, type GradeWritingRequest, type WritingFeedback } from "@/lib/ai/schema";
import { recordWriting } from "@/lib/store/actions";
import { theoryHref } from "@/lib/theory-href";
import { useLesson } from "./lesson-context";
import { RichText } from "./rich-text";

const tone = (s: number) => (s >= 8 ? "text-success" : s >= 6 ? "text-accent" : s >= 4 ? "text-warn" : "text-danger");
const bar = (s: number) => (s >= 8 ? "bg-success" : s >= 6 ? "bg-accent" : s >= 4 ? "bg-warn" : "bg-danger");

const ERROR_TYPE: Record<string, string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  spelling: "Chính tả",
  punctuation: "Dấu câu",
  register: "Giọng văn",
  coherence: "Mạch lạc",
};

/** Hiển thị kết quả AI chấm bài Viết. */
export function WritingFeedbackView({ feedback }: { feedback: WritingFeedback }) {
  const { course, theory, lang } = useLesson();
  const [showImproved, setShowImproved] = useState(false);
  const zh = lang === "zh" ? "zh" : "";

  return (
    <section className="mt-4 space-y-5 rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-accent-soft">
          <span className={`text-3xl font-bold ${tone(feedback.overall)}`}>{feedback.overall}</span>
          <span className="text-[11px] text-muted">/ 10</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">Kết quả chấm</p>
          <p className="text-sm text-muted">
            {feedback.wordCount} {lang === "zh" ? "chữ" : "từ"} · chấm bởi {feedback.provider === "claude" ? "Claude" : "Gemini"} ({feedback.model}) ·{" "}
            {new Date(feedback.gradedAt).toLocaleString("vi-VN")}
          </p>
          <p className="text-xs text-warn">Điểm do AI ước tính — dùng để tham khảo, nên đối chiếu với bài mẫu.</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {feedback.criteria.map((c) => (
          <div key={c.key} className="rounded-xl bg-accent-soft/40 p-3">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span>{CRITERIA_LABEL[c.key]}</span>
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

      {feedback.requiredPoints.length > 0 && (
        <div>
          <h3 className="font-semibold">Các ý bắt buộc</h3>
          <ul className="mt-2 space-y-2">
            {feedback.requiredPoints.map((p, i) => (
              <li key={i} className="flex gap-2 text-sm">
                {p.status === "covered" ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />
                ) : p.status === "partial" ? (
                  <CircleDashed size={18} className="mt-0.5 shrink-0 text-warn" />
                ) : (
                  <CircleAlert size={18} className="mt-0.5 shrink-0 text-danger" />
                )}
                <span>
                  <strong className="font-semibold">{p.point}</strong>{" "}
                  <span className="text-muted">— {p.status === "covered" ? "đã đủ" : p.status === "partial" ? "còn sơ sài" : "thiếu"}.</span>{" "}
                  <RichText text={p.comment} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.errors.length > 0 && (
        <div>
          <h3 className="font-semibold">Lỗi cần sửa ({feedback.errors.length})</h3>
          <ul className="mt-2 space-y-2.5">
            {feedback.errors.map((e, i) => {
              const t = e.theoryTag ? theory[e.theoryTag] : undefined;
              return (
                <li key={i} className="space-y-1 rounded-xl bg-danger-soft/40 p-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-danger">{ERROR_TYPE[e.type] ?? e.type}</p>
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
                    <Link href={theoryHref(course, t)} className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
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

      {feedback.improvedVersion && (
        <div>
          <button
            type="button"
            onClick={() => setShowImproved((v) => !v)}
            className="inline-flex items-center gap-1 font-semibold text-accent"
          >
            <ChevronDown size={18} className={showImproved ? "rotate-180 transition" : "transition"} /> Bài của bạn được nâng cấp
          </button>
          {showImproved && (
            <p lang={lang} className={`mt-2 whitespace-pre-line rounded-xl bg-success-soft/50 p-4 leading-relaxed ${zh}`}>
              {feedback.improvedVersion}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Nút "Chấm bằng AI" + hiển thị kết quả mới nhất. Tự lưu kết quả vào kho (đồng bộ Supabase).
 */
export function AiGradePanel({
  taskId,
  source,
  lessonId,
  examPart,
  text,
  request,
  latest,
  minRequired,
}: {
  taskId: string;
  source: "apply" | "practice";
  lessonId?: string;
  examPart?: string;
  text: string;
  request: Omit<GradeWritingRequest, "text" | "theory" | "course">;
  latest?: WritingFeedback;
  minRequired: number;
}) {
  const { course, courseId, theory, lang } = useLesson();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = lang === "zh" ? (text.match(/\p{Script=Han}/gu) ?? []).length : text.trim() ? text.trim().split(/\s+/).length : 0;
  const tooShort = count < (minRequired > 0 && minRequired < 10 ? 4 : Math.max(10, Math.round(minRequired * 0.5))); // <10 = đặt 1 câu

  async function grade() {
    setBusy(true);
    setError(null);
    try {
      const feedback = await requestWritingGrade({
        ...request,
        course: course === "hsk4" ? "hsk4" : "vstep",
        text,
        theory: Object.values(theory)
          .slice(0, 80)
          .map((t) => ({ id: t.id, title: t.title })),
      });
      recordWriting(courseId, {
        id: `${taskId}:${Date.now()}`,
        taskId,
        source,
        lessonId,
        examPart,
        text,
        feedback,
        createdAt: new Date().toISOString(),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={grade}
        disabled={busy || tooShort}
        className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-5 py-2.5 font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-50"
      >
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
        {busy ? "Đang chấm… (có thể mất 30–60 giây)" : latest ? "Chấm lại bằng AI" : "Chấm bằng AI"}
      </button>
      {tooShort && !busy && <p className="mt-1 text-sm text-muted">Viết ít nhất khoảng một nửa độ dài yêu cầu rồi hãy chấm.</p>}
      {error && <p className="mt-2 rounded-xl bg-warn-soft p-3 text-sm text-warn">{error} Bài viết của bạn vẫn được giữ nguyên.</p>}
      {latest && <WritingFeedbackView feedback={latest} />}
    </div>
  );
}
