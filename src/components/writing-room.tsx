"use client";

import { useState } from "react";
import { CheckCircle2, Circle, FileText, PenLine } from "lucide-react";
import type { Question } from "@/schemas/question";
import type { PartGuide } from "@/schemas/practice";
import { updateLesson, useLessonProgress, writingsFor } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "./lesson-context";
import { RichText } from "./rich-text";
import { AiGradePanel } from "./writing-feedback";

type WritingTask = Extract<Question, { type: "letter" | "essay" | "short_writing" }>;

const LETTER_TYPE: Record<string, string> = {
  complaint: "Thư phàn nàn",
  request_info: "Thư hỏi thông tin",
  application: "Thư xin việc / đăng ký",
  suggestion: "Thư đề nghị",
  advice: "Thư khuyên nhủ",
  invitation: "Thư mời / trả lời lời mời",
  apology: "Thư xin lỗi",
  thanks: "Thư cảm ơn",
  narrative: "Thư kể chuyện",
};
const ESSAY_TYPE: Record<string, string> = {
  opinion: "Luận quan điểm",
  discussion: "Thảo luận 2 quan điểm",
  advantages_disadvantages: "Lợi – hại",
  problem_solution: "Vấn đề – giải pháp",
  two_part: "Câu hỏi kép",
};

const STD_CHECKS = [
  "Trả lời đủ TẤT CẢ các ý đề yêu cầu, theo đúng thứ tự",
  "Đúng giọng văn (trang trọng / thân mật) từ đầu đến cuối",
  "Đủ số từ tối thiểu",
  "Mỗi đoạn có 1 ý chính, có từ nối giữa các ý",
  "Có ít nhất 3–4 câu phức (mệnh đề quan hệ, điều kiện, bị động…)",
  "Đã soát lỗi hay mắc: chia động từ, mạo từ, số nhiều, chính tả",
];

function words(text: string, zh: boolean) {
  if (zh) return (text.match(/\p{Script=Han}/gu) ?? []).length;
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/**
 * Phòng viết 6 bước (plan.md 7.4f): Đề & ý bắt buộc → Dàn ý → Viết → Tự kiểm tra → Chấm AI → Bài mẫu.
 * Bài nháp & dàn ý tự lưu (đồng bộ giữa các thiết bị).
 */
export function WritingRoom({ task, guide, examPart }: { task: WritingTask; guide?: PartGuide; examPart: string }) {
  const { courseId, lang } = useLesson();
  const zh = lang === "zh";
  const store = `practice:${examPart}`;
  const progress = useLessonProgress(courseId, store);
  const latest = writingsFor(useCourseData(courseId), task.id)[0]?.feedback;
  const [band, setBand] = useState(0);

  const drafts = progress?.drafts ?? {};
  const text = drafts[task.id] ?? "";
  const ticked = progress?.checklist?.[task.id] ?? [];
  const min = (task.type === "short_writing" ? (task.minChars ?? task.minWords) : task.minWords) ?? 0;
  const count = words(text, zh);
  const paragraphs = text.split(/\n\s*\n|\n/).filter((p) => p.trim());
  const checks = [...task.requiredPoints.map((p) => `Đã viết: ${p}`), ...STD_CHECKS];

  const setDraft = (key: string, value: string) =>
    updateLesson(courseId, store, (p) => ({ ...p, drafts: { ...p.drafts, [key]: value } }));
  const toggle = (i: number) =>
    updateLesson(courseId, store, (p) => {
      const cur = p.checklist?.[task.id] ?? [];
      return { ...p, checklist: { ...p.checklist, [task.id]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } };
    });

  const typeLabel =
    task.type === "letter" ? LETTER_TYPE[task.letterType] : task.type === "essay" ? ESSAY_TYPE[task.essayType] : "Đoạn văn";

  return (
    <div className="space-y-5">
      {/* 1. Đề */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Step n={1} title="Đọc đề & xác định ý bắt buộc" />
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">{typeLabel}</span>
          {task.type === "letter" && (
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">{task.register === "formal" ? "Trang trọng" : "Thân mật"}</span>
          )}
          {min > 0 && <span className="rounded-full bg-accent-soft px-2.5 py-1 text-accent">≥ {min} {zh ? "chữ" : "từ"}</span>}
        </div>
        <p lang={lang} className={`mt-3 whitespace-pre-line rounded-xl border-l-4 border-accent bg-accent-soft/50 p-4 ${zh ? "zh" : ""}`}>
          {task.prompt}
        </p>
        {task.requiredPoints.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-semibold">Bài viết PHẢI có:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {task.requiredPoints.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 2. Dàn ý */}
      {guide && guide.outline.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <Step n={2} title="Lập dàn ý (3–5 phút)" />
          <div className="mt-3 space-y-3">
            {guide.outline.map((o, i) => (
              <label key={i} className="block">
                <span className="text-sm font-semibold">{o.label}</span>
                <span className="block text-xs text-muted">
                  <RichText text={o.hint} />
                </span>
                <textarea
                  rows={2}
                  value={drafts[`${task.id}:outline:${i}`] ?? ""}
                  onChange={(e) => setDraft(`${task.id}:outline:${i}`, e.target.value)}
                  placeholder="Ghi ý chính (tiếng Việt hoặc tiếng Anh đều được)…"
                  className="mt-1 w-full rounded-xl border-2 border-border bg-card p-2.5 text-sm outline-none focus:border-accent"
                />
              </label>
            ))}
          </div>
        </section>
      )}

      {/* 3. Viết */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Step n={3} title="Viết bài" />
        <textarea
          value={text}
          onChange={(e) => setDraft(task.id, e.target.value)}
          rows={14}
          lang={lang}
          placeholder={zh ? "在这里写…" : "Write your answer here…"}
          className={`mt-3 w-full rounded-xl border-2 border-border bg-card p-3 leading-relaxed outline-none focus:border-accent ${zh ? "zh" : ""}`}
        />
        <div className="mt-1 flex flex-wrap justify-between gap-2 text-sm">
          <span className={count >= min ? "font-semibold text-success" : "text-muted"}>
            {count}/{min} {zh ? "chữ" : "từ"}
          </span>
          {!zh && paragraphs.length > 1 && (
            <span className="text-muted">Số từ từng đoạn: {paragraphs.map((p) => words(p, false)).join(" · ")}</span>
          )}
        </div>
      </section>

      {/* 4. Tự kiểm tra */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Step n={4} title="Tự kiểm tra trước khi nộp" />
        <ul className="mt-3 space-y-1.5">
          {checks.map((c, i) => {
            const on = ticked.includes(i);
            return (
              <li key={i}>
                <button type="button" onClick={() => toggle(i)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1 text-left hover:bg-accent-soft/60">
                  {on ? <CheckCircle2 size={20} className="shrink-0 text-success" /> : <Circle size={20} className="shrink-0 text-muted" />}
                  <span className={on ? "text-success" : ""}>{c}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 5. Chấm AI */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Step n={5} title="Chấm bằng AI" />
        <AiGradePanel
          taskId={task.id}
          source="practice"
          examPart={examPart}
          text={text}
          latest={latest}
          minRequired={min}
          request={{
            kind: task.type,
            prompt: task.prompt,
            requiredPoints: task.requiredPoints,
            register: task.type === "letter" ? task.register : undefined,
            letterType: task.type === "letter" ? task.letterType : undefined,
            essayType: task.type === "essay" ? task.essayType : undefined,
            minWords: task.type === "short_writing" ? task.minWords : task.minWords,
            minChars: task.type === "short_writing" ? task.minChars : undefined,
            mustUse: [],
            anchors: task.modelAnswers.slice(0, 3).map((m) => ({ band: m.band, text: m.text })),
          }}
        />
      </section>

      {/* 6. Bài mẫu */}
      {task.modelAnswers.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <Step n={6} title="So sánh với bài mẫu" />
          <div className="mt-3 flex flex-wrap gap-2" role="tablist">
            {task.modelAnswers.map((m, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={band === i}
                onClick={() => setBand(i)}
                className={`rounded-full px-3 py-1 text-sm font-semibold ${band === i ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"}`}
              >
                Mức ~{m.band}
              </button>
            ))}
          </div>
          {task.modelAnswers[band] && (
            <div className="mt-3 space-y-3">
              <p lang={lang} className={`whitespace-pre-line rounded-xl bg-success-soft/40 p-4 leading-relaxed ${zh ? "zh" : ""}`}>
                {task.modelAnswers[band].text}
              </p>
              {task.modelAnswers[band].notes && (
                <p className="rounded-xl bg-accent-soft/50 p-4 text-sm">
                  <span className="font-semibold">Vì sao ở mức này: </span>
                  <RichText text={task.modelAnswers[band].notes!} />
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-lg font-bold">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-sm text-white">{n}</span>
      {title}
    </h3>
  );
}

/** Danh sách đề Viết của một phần thi — chọn đề để mở phòng viết. */
export function WritingPractice({ tasks, guide, examPart }: { tasks: WritingTask[]; guide?: PartGuide; examPart: string }) {
  const { courseId } = useLesson();
  const data = useCourseData(courseId);
  const [openId, setOpenId] = useState<string | null>(null);
  const task = tasks.find((t) => t.id === openId);

  if (task)
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => setOpenId(null)} className="text-sm font-medium text-accent hover:underline">
          ← Chọn đề khác
        </button>
        <WritingRoom task={task} guide={guide} examPart={examPart} />
      </div>
    );

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {tasks.map((t) => {
        const last = writingsFor(data, t.id)[0]?.feedback;
        const label = t.type === "letter" ? LETTER_TYPE[t.letterType] : t.type === "essay" ? ESSAY_TYPE[t.essayType] : "Đoạn văn";
        return (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => {
                setOpenId(t.id);
                window.scrollTo({ top: 0 });
              }}
              className="flex h-full w-full flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4 text-left shadow-sm transition hover:border-accent"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
                <PenLine size={14} /> {label}
              </span>
              <span className="line-clamp-3 text-sm">{t.prompt}</span>
              <span className="mt-auto inline-flex items-center gap-1 text-xs text-muted">
                <FileText size={14} />
                {last ? `Lần chấm gần nhất: ${last.overall}/10` : "Chưa làm"}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
