"use client";

import { useRef, useState } from "react";
import { Loader2, Mic, Play, Sparkles, Square, Volume2, VolumeX } from "lucide-react";
import { playPrompt, segmentsFor, taskTitle, type SpeakingTask } from "@/lib/speech/segments";
import { requestSpeakingGrade } from "@/lib/ai/client";
import { useRecorder } from "@/lib/speech/recorder";
import { saveClip } from "@/lib/speech/audio-store";
import { recordSpeaking, speakingsFor } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "../lesson-context";
import { RichText } from "../rich-text";
import { SpeakingFeedbackView } from "./speaking-feedback";

type Phase = "ready" | "say" | "prep" | "record" | "review";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

export function SpeakingSession({ task, partLabel }: { task: SpeakingTask; partLabel: string }) {
  const { courseId, course, lang, theory } = useLesson();
  const data = useCourseData(courseId);
  const latest = speakingsFor(data, task.id)[0]?.feedback;
  const segs = segmentsFor(task);
  const cues = task.type === "open_speaking" ? task.cues : [];

  const [phase, setPhase] = useState<Phase>("ready");
  const [idx, setIdx] = useState(0);
  const [voice, setVoice] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [clips, setClips] = useState<{ blob: Blob; url: string; seconds: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSample, setShowSample] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const idxRef = useRef(0);

  const r = useRecorder(300, (rec) => {
    const i = idxRef.current;
    setClips((c) => {
      const next = [...c];
      next[i] = { blob: rec.blob, url: URL.createObjectURL(rec.blob), seconds: rec.seconds };
      return next;
    });
    if (i + 1 < segs.length) runSegment(i + 1);
    else setPhase("review");
  });

  function clearTimer() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }

  function countdownThen(seconds: number, then: () => void) {
    clearTimer();
    setCountdown(seconds);
    const end = Date.now() + seconds * 1000;
    timer.current = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      setCountdown(left);
      if (left <= 0) {
        clearTimer();
        then();
      }
    }, 250);
  }

  function startRecording(i: number) {
    setPhase("record");
    setCountdown(segs[i].seconds);
    void r.start(segs[i].seconds);
    countdownThen(segs[i].seconds, () => {});
  }

  function runSegment(i: number) {
    idxRef.current = i;
    setIdx(i);
    const seg = segs[i];
    const afterSay = () => (seg.prep > 0 ? (setPhase("prep"), countdownThen(seg.prep, () => startRecording(i))) : startRecording(i));
    if (voice || seg.audio) {
      setPhase("say");
      playPrompt(seg, lang === "zh" ? "zh" : "en", afterSay);
    } else afterSay();
  }

  function begin() {
    setClips([]);
    setError(null);
    runSegment(0);
  }

  function restart() {
    clearTimer();
    window.speechSynthesis?.cancel();
    setPhase("ready");
    setIdx(0);
    setClips([]);
  }

  async function grade() {
    setBusy(true);
    setError(null);
    try {
      const total = clips.reduce((n, c) => n + (c?.seconds ?? 0), 0);
      const feedback = await requestSpeakingGrade(
        {
          course: course === "hsk4" ? "hsk4" : "vstep",
          mode: "answer",
          partLabel,
          prompt: taskTitle(task),
          cues,
          questions: segs.map((s) => s.gradeText),
          theory: Object.values(theory)
            .slice(0, 80)
            .map((t) => ({ id: t.id, title: t.title })),
        },
        clips.map((c) => c.blob),
        total,
      );
      const id = `${task.id}:${Date.now()}`;
      const audioKeys = clips.map((_, i) => `${courseId}:${id}:${i}`);
      await Promise.all(clips.map((c, i) => saveClip(audioKeys[i], c.blob)));
      recordSpeaking(courseId, {
        id,
        taskId: task.id,
        mode: voice ? "examiner" : "answer",
        examPart: task.examPart,
        audioKeys,
        durationSec: total,
        feedback,
        createdAt: new Date().toISOString(),
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const seg = segs[idx];
  const zh = lang === "zh" ? "zh" : "";
  const picture = segs.find((s) => s.image);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">{partLabel}</p>
        <p lang={lang} className={`mt-2 whitespace-pre-line rounded-xl border-l-4 border-accent bg-accent-soft/50 p-4 font-medium ${zh}`}>
          {taskTitle(task)}
        </p>
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/${picture.image}`} alt="Tranh đề bài" className="mx-auto mt-3 w-full max-w-md rounded-xl border border-border bg-white" />
        )}
        {cues.length > 0 && (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {cues.map((c, i) => (
              <li key={i} lang={lang} className={`rounded-lg bg-accent-soft/40 px-3 py-2 text-sm ${zh}`}>
                {c}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted">
          {segs.length} lượt nói ·{" "}
          {segs.map((s) => `${s.prep ? `${s.prep}s chuẩn bị + ` : ""}${s.seconds}s`).join(" · ")}
        </p>
      </section>

      <section className="rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
        {phase === "ready" && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={begin}
              className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-5 py-3 font-semibold text-white shadow"
            >
              <Play size={18} /> Bắt đầu như phòng thi
            </button>
            <button type="button" onClick={() => setVoice((v) => !v)} className="inline-flex items-center gap-1 rounded-xl border-2 border-border px-3 py-2 text-sm font-medium">
              {voice ? <Volume2 size={16} /> : <VolumeX size={16} />} Giám khảo đọc câu hỏi: {voice ? "bật" : "tắt"}
            </button>
            <p className="w-full text-sm text-muted">Hệ thống tự chuyển câu, tự ghi âm và tự dừng khi hết giờ — giống thi thật. Hãy chuẩn bị micro & tai nghe.</p>
          </div>
        )}

        {(phase === "say" || phase === "prep" || phase === "record") && seg && (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-muted">
              Lượt {idx + 1}/{segs.length}
            </p>
            <p lang={lang} className={`text-lg font-semibold ${zh}`}>
              {seg.question}
            </p>
            {phase === "say" && (
              <p className="inline-flex items-center gap-2 text-accent">
                <Volume2 size={18} className="animate-pulse" /> Giám khảo đang hỏi…
              </p>
            )}
            {phase === "prep" && (
              <div className="rounded-xl bg-warn-soft p-4">
                <p className="font-semibold text-warn">Chuẩn bị: {fmt(countdown)}</p>
                <p className="text-sm">Ghi nhanh vài từ khóa ra giấy. Hết giờ sẽ tự bắt đầu ghi âm.</p>
                <button type="button" onClick={() => (clearTimer(), startRecording(idx))} className="mt-2 text-sm font-semibold text-accent hover:underline">
                  Sẵn sàng, nói ngay →
                </button>
              </div>
            )}
            {phase === "record" && (
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-danger-soft/50 p-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger text-white ring-4 ring-danger/25">
                  <Mic size={22} />
                </span>
                <div className="min-w-32 flex-1">
                  <p className="font-semibold text-danger">● Đang ghi âm — còn {fmt(countdown)}</p>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-card">
                    <div className="h-full rounded-full bg-danger transition-[width] duration-75" style={{ width: `${Math.min(100, 8 + r.level * 140)}%` }} />
                  </div>
                </div>
                <button type="button" onClick={() => (clearTimer(), r.stop())} className="inline-flex items-center gap-1 rounded-xl bg-card px-3 py-2 text-sm font-semibold ring-1 ring-border">
                  <Square size={14} fill="currentColor" /> Xong câu này
                </button>
              </div>
            )}
            {r.error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{r.error}</p>}
          </div>
        )}

        {phase === "review" && (
          <div className="space-y-4">
            <p className="font-semibold text-success">Xong! Nghe lại bài nói của bạn:</p>
            <ol className="space-y-3">
              {segs.map((s, i) => (
                <li key={i} className="rounded-xl bg-accent-soft/30 p-3">
                  <p lang={lang} className={`text-sm font-medium ${zh}`}>
                    {i + 1}. {s.question}
                  </p>
                  {clips[i] && <audio controls src={clips[i].url} className="mt-2 w-full" />}
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={grade}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-5 py-2.5 font-semibold text-white shadow disabled:opacity-50"
              >
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {busy ? "AI đang nghe & chấm… (10–60 giây)" : "Chấm bằng AI"}
              </button>
              <button type="button" onClick={restart} className="rounded-xl border-2 border-border px-4 py-2 font-semibold">
                Nói lại từ đầu
              </button>
            </div>
            {error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{error} Bản ghi vẫn còn — bấm chấm lại sau.</p>}
          </div>
        )}
        {latest && phase !== "say" && phase !== "prep" && phase !== "record" && <SpeakingFeedbackView feedback={latest} />}
      </section>

      {task.type === "repeat_after" && phase === "review" && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h3 className="font-semibold">Câu gốc</h3>
          <p lang={lang} className={`mt-2 rounded-xl bg-success-soft/40 p-4 text-lg ${zh}`}>
            {task.text}
          </p>
          {task.pinyin && <p className="pinyin mt-1 text-sm text-accent">{task.pinyin}</p>}
        </section>
      )}

      {task.type !== "repeat_after" && (task.outline.length > 0 || task.sampleAnswer) && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          {task.outline.length > 0 && (
            <>
              <h3 className="font-semibold">Dàn ý gợi ý</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {task.outline.map((o, i) => (
                  <li key={i}>
                    <RichText text={o} />
                  </li>
                ))}
              </ul>
            </>
          )}
          {task.sampleAnswer && (
            <div className="mt-3">
              <button type="button" onClick={() => setShowSample((v) => !v)} className="font-semibold text-accent hover:underline">
                {showSample ? "Ẩn câu trả lời mẫu" : "Xem câu trả lời mẫu"}
              </button>
              {showSample && (
                <div className="mt-2 space-y-2">
                  <p lang={lang} className={`whitespace-pre-line rounded-xl bg-success-soft/40 p-4 leading-relaxed ${zh}`}>
                    {task.sampleAnswer}
                  </p>
                  {task.sampleNotes && (
                    <p className="text-sm">
                      <span className="font-semibold">Vì sao tốt: </span>
                      <RichText text={task.sampleNotes} />
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Danh sách đề nói của một phần thi. */
export function SpeakingPractice({ tasks, partLabel }: { tasks: SpeakingTask[]; partLabel: string }) {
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
        <SpeakingSession key={task.id} task={task} partLabel={partLabel} />
      </div>
    );
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {tasks.map((t) => {
        const last = speakingsFor(data, t.id)[0]?.feedback;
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
                <Mic size={14} /> {partLabel}
              </span>
              <span className="line-clamp-3 text-sm">{t.type === "repeat_after" ? `${taskTitle(t)} · câu ${tasks.indexOf(t) + 1}` : t.type === "picture_talk" ? `${taskTitle(t)} · tranh ${tasks.indexOf(t) + 1}` : t.prompt}</span>
              <span className="mt-auto text-xs text-muted">{last ? `Lần chấm gần nhất: ${last.overall}/10` : "Chưa luyện"}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
