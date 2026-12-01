"use client";

import { useState } from "react";
import { CheckCircle2, Circle, Eye, EyeOff, Mic, PenLine } from "lucide-react";
import type { ApplyTask } from "@/schemas/course";
import { updateLesson, useLessonProgress, writingsFor } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { AiGradePanel } from "./writing-feedback";
import { useLesson } from "./lesson-context";
import { RichText } from "./rich-text";
import { SpeakButton } from "./speak-button";

/** Đếm từ (tiếng Anh) hoặc chữ Hán (tiếng Trung — chỉ tính chữ, không tính dấu câu). */
export function countText(text: string, lang: "en" | "zh") {
  if (lang === "zh") return (text.match(/\p{Script=Han}/gu) ?? []).length;
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Cấu trúc bắt buộc đã xuất hiện chưa — "不但…而且…" cần đủ cả 2 phần. */
export function usesPattern(text: string, pattern: string) {
  const parts = pattern
    .split(/…|\.\.\./)
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  const t = text.toLowerCase();
  return parts.every((p) => t.includes(p));
}

export function minRequired(task: ApplyTask) {
  return task.minChars ?? task.minWords ?? 0;
}

export function ApplyTaskCard({ task, index }: { task: ApplyTask; index: number }) {
  const { courseId, lessonId, lang } = useLesson();
  const progress = useLessonProgress(courseId, lessonId);
  const latest = writingsFor(useCourseData(courseId), task.id)[0]?.feedback;
  const [showModel, setShowModel] = useState(false);

  const draft = progress?.drafts?.[task.id] ?? "";
  const ticked = progress?.checklist?.[task.id] ?? [];
  const count = countText(draft, lang);
  const min = minRequired(task);
  const unit = lang === "zh" ? "chữ" : "từ";

  const setDraft = (text: string) =>
    updateLesson(courseId, lessonId, (p) => ({ ...p, drafts: { ...p.drafts, [task.id]: text } }));
  const toggleTick = (i: number) =>
    updateLesson(courseId, lessonId, (p) => {
      const cur = p.checklist?.[task.id] ?? [];
      return { ...p, checklist: { ...p.checklist, [task.id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } };
    });

  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
        {task.mode === "writing" ? <PenLine size={14} /> : <Mic size={14} />}
        Nhiệm vụ {index} · {task.mode === "writing" ? "Viết" : "Nói"}
        {task.register && ` · ${task.register === "formal" ? "trang trọng" : "thân mật"}`}
      </p>
      <h2 className="mt-1 text-xl font-bold">{task.title}</h2>
      <p className="mt-2 text-muted">
        <RichText text={task.situation} />
      </p>

      <div className="mt-3 rounded-xl border-l-4 border-accent bg-accent-soft/60 p-4">
        <p lang={lang} className={`whitespace-pre-line ${lang === "zh" ? "zh" : ""}`}>
          {task.prompt}
        </p>
        {min > 0 && (
          <p className="mt-2 text-sm font-medium">
            Yêu cầu: tối thiểu {min} {unit}
          </p>
        )}
      </div>

      {task.mustUse.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Bắt buộc dùng:</span>
          {task.mustUse.map((m) => {
            const ok = usesPattern(draft, m);
            return (
              <span
                key={m}
                lang={lang}
                className={`rounded-full px-3 py-0.5 font-medium ${ok ? "bg-success-soft text-success" : "bg-warn-soft text-warn"} ${lang === "zh" ? "zh" : ""}`}
              >
                {ok ? "✓ " : ""}
                {m}
              </span>
            );
          })}
        </div>
      )}

      {task.mode === "writing" ? (
        <div className="mt-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={10}
            lang={lang}
            placeholder={lang === "zh" ? "在这里写…" : "Write your answer here…"}
            className={`w-full rounded-xl border-2 border-border bg-card p-3 leading-relaxed outline-none focus:border-accent ${lang === "zh" ? "zh" : ""}`}
          />
          <div className="mt-1 flex justify-between text-sm">
            <span className={count >= min ? "font-semibold text-success" : "text-muted"}>
              {count}/{min} {unit}
            </span>
            <span className="text-muted">Bài nháp tự lưu</span>
          </div>
          <AiGradePanel
            taskId={task.id}
            source="apply"
            lessonId={lessonId}
            text={draft}
            latest={latest}
            minRequired={min}
            request={{
              kind: lang === "zh" ? "short_writing" : task.register === "formal" || task.register === "informal" ? "letter" : "short_writing",
              prompt: `${task.situation}

${task.prompt}`,
              requiredPoints: task.checklist,
              register: task.register,
              minWords: task.minWords,
              minChars: task.minChars,
              mustUse: task.mustUse,
              anchors: [],
            }}
          />
        </div>
      ) : (
        <p className="mt-3 rounded-xl bg-warn-soft p-3 text-sm text-warn">
          Ghi âm & chấm phát âm sẽ có ở GĐ 4. Hiện tại: nói to câu trả lời (bấm giờ ~1–2 phút), tự đối chiếu checklist rồi nghe bài mẫu.
        </p>
      )}

      <div className="mt-4">
        <h3 className="font-semibold">Tự kiểm tra</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {task.checklist.map((c, i) => {
            const on = ticked.includes(i);
            return (
              <li key={i}>
                <button type="button" onClick={() => toggleTick(i)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1 text-left hover:bg-accent-soft/60">
                  {on ? <CheckCircle2 size={20} className="shrink-0 text-success" /> : <Circle size={20} className="shrink-0 text-muted" />}
                  <span className={on ? "text-success" : ""}>
                    <RichText text={c} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => setShowModel((s) => !s)}
        className="mt-4 inline-flex items-center gap-1 rounded-xl border-2 border-accent px-4 py-1.5 text-sm font-semibold text-accent hover:bg-accent-soft"
      >
        {showModel ? <EyeOff size={16} /> : <Eye size={16} />} {showModel ? "Ẩn bài mẫu" : "Xem bài mẫu"}
      </button>
      {showModel && (
        <div className="mt-3 rounded-xl bg-success-soft/60 p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-success">Bài mẫu</p>
            <SpeakButton text={task.modelAnswer} lang={lang} />
          </div>
          <p lang={lang} className={`mt-1 whitespace-pre-line leading-relaxed ${lang === "zh" ? "zh" : ""}`}>
            {task.modelAnswer}
          </p>
          {task.modelNotes && (
            <p className="mt-3 border-t border-success/30 pt-2 text-sm">
              <span className="font-semibold">Vì sao bài mẫu đạt điểm cao: </span>
              <RichText text={task.modelNotes} />
            </p>
          )}
        </div>
      )}
    </article>
  );
}
