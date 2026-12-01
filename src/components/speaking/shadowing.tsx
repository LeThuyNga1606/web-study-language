"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Mic, Sparkles, Square } from "lucide-react";
import { requestSpeakingGrade } from "@/lib/ai/client";
import type { ShadowFeedback } from "@/lib/ai/speaking";
import { browserSttSupported, compareToTarget, startBrowserStt, type WordMatch } from "@/lib/speech/browser-stt";
import { useRecorder } from "@/lib/speech/recorder";
import { saveClip } from "@/lib/speech/audio-store";
import { recordSpeaking, speakingsFor } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import { useLesson } from "../lesson-context";
import { SpeakButton } from "../speak-button";
import { ShadowFeedbackView } from "./speaking-feedback";

export type ShadowSentence = { id: string; text: string; translation: string; pinyin?: string; lessonId: string; lessonTitle: string };

/**
 * Shadowing (F14): nghe câu mẫu → nói theo → so từng từ ngay (nhận dạng của trình duyệt, miễn phí)
 * → tùy chọn "Chấm phát âm bằng AI" (Gemini nghe trực tiếp, chấm cả thanh điệu tiếng Trung).
 */
export function Shadowing({ sentences, lessons }: { sentences: ShadowSentence[]; lessons: { id: string; title: string }[] }) {
  const { courseId, course, lang } = useLesson();
  const data = useCourseData(courseId);
  const [lesson, setLesson] = useState(lessons[0]?.id ?? "");
  const list = useMemo(() => sentences.filter((s) => !lesson || s.lessonId === lesson), [sentences, lesson]);
  const [i, setI] = useState(0);
  const s = list[Math.min(i, list.length - 1)];

  const [heard, setHeard] = useState("");
  const [local, setLocal] = useState<{ words: WordMatch[]; score: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ai, setAi] = useState<ShadowFeedback | null>(null);
  const stopStt = useRef<(() => void) | null>(null);
  const heardRef = useRef("");
  const sentenceRef = useRef(s);
  useEffect(() => {
    sentenceRef.current = s;
  }, [s]);

  const r = useRecorder(30, () => {
    stopStt.current?.();
    stopStt.current = null;
    // đợi kết quả nhận dạng cuối cùng rồi so sánh
    setTimeout(() => {
      const cur = sentenceRef.current;
      if (cur && heardRef.current) setLocal(compareToTarget(cur.text, heardRef.current, lang));
    }, 600);
  });

  function go(n: number) {
    setI(Math.max(0, Math.min(list.length - 1, n)));
    setHeard("");
    heardRef.current = "";
    setLocal(null);
    setAi(null);
    setError(null);
    r.reset();
  }

  function record() {
    setHeard("");
    heardRef.current = "";
    setLocal(null);
    setAi(null);
    setError(null);
    void r.start(Math.min(30, 4 + (s?.text.length ?? 40) / 6));
    stopStt.current = startBrowserStt(lang, (t) => {
      heardRef.current = t;
      setHeard(t);
    });
  }

  async function gradeAi() {
    if (!r.recording || !s) return;
    setBusy(true);
    setError(null);
    try {
      const fb = await requestSpeakingGrade({ course: course === "hsk4" ? "hsk4" : "vstep", mode: "shadow", targetText: s.text, questions: ["Đọc lại câu mẫu"] }, [r.recording.blob], r.recording.seconds);
      setAi(fb);
      const id = `shadow:${s.id}:${Date.now()}`;
      const key = `${courseId}:${id}:0`;
      await saveClip(key, r.recording.blob);
      recordSpeaking(courseId, { id, taskId: `shadow:${s.id}`, mode: "shadow", audioKeys: [key], durationSec: r.recording.seconds, shadow: fb, createdAt: new Date().toISOString() });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!s) return <p className="text-muted">Chưa có câu mẫu — hãy học ít nhất một bài.</p>;
  const zh = lang === "zh" ? "zh" : "";
  const best = speakingsFor(data, `shadow:${s.id}`)[0]?.shadow?.accuracy;
  const recording = r.state === "recording";

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select
          value={lesson}
          onChange={(e) => {
            setLesson(e.target.value);
            setI(0);
            go(0);
          }}
          aria-label="Chọn bài"
          className="rounded-full border border-border bg-card px-3 py-1.5 text-sm"
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">
          Câu {Math.min(i, list.length - 1) + 1}/{list.length}
          {best !== undefined && ` · lần trước: ${best}%`}
        </span>
      </div>

      <div className="rounded-2xl bg-linear-to-br from-accent-soft to-card p-5 text-center">
        {s.pinyin && <p className="pinyin text-accent">{s.pinyin}</p>}
        <p lang={lang} className={`text-xl font-semibold leading-relaxed ${zh}`}>
          {local ? (
            <span className="inline-flex flex-wrap justify-center gap-x-1.5 gap-y-1">
              {local.words.map((w, k) => (
                <span key={k} className={w.ok ? "text-success" : "rounded bg-danger-soft px-1 text-danger"}>
                  {w.text}
                </span>
              ))}
            </span>
          ) : (
            s.text
          )}
        </p>
        <p className="mt-1 text-sm text-muted">{s.translation}</p>
        <div className="mt-3 flex justify-center">
          <SpeakButton text={s.text} lang={lang} size={22} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {recording ? (
          <button type="button" onClick={r.stop} aria-label="Dừng" className="flex h-14 w-14 items-center justify-center rounded-full bg-danger text-white shadow-lg ring-4 ring-danger/25">
            <Square size={22} fill="currentColor" />
          </button>
        ) : (
          <button type="button" onClick={record} aria-label="Nói theo" className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-white shadow-lg">
            <Mic size={24} />
          </button>
        )}
        <div className="min-w-40 flex-1">
          <p className={`text-sm ${recording ? "font-semibold text-danger" : "text-muted"}`}>
            {recording ? "● Đang nghe bạn nói…" : "Nghe câu mẫu 🔊 rồi bấm micro để nói theo"}
          </p>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-accent-soft">
            <div className={`h-full rounded-full ${recording ? "bg-danger" : "bg-accent"}`} style={{ width: `${recording ? Math.min(100, 8 + r.level * 140) : local ? local.score : 0}%` }} />
          </div>
        </div>
        {local && <span className={`text-2xl font-bold ${local.score >= 85 ? "text-success" : local.score >= 60 ? "text-accent" : "text-warn"}`}>{local.score}%</span>}
      </div>
      {r.error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{r.error}</p>}
      {heard && <p className="text-sm text-muted">Trình duyệt nghe được: “{heard}”</p>}
      {!browserSttSupported() && <p className="text-xs text-muted">Trình duyệt này không có nhận dạng giọng nói sẵn — dùng nút chấm bằng AI.</p>}

      {r.recording && !recording && (
        <div className="space-y-2">
          <audio controls src={r.recording.url} className="w-full" />
          <button
            type="button"
            onClick={gradeAi}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-accent px-4 py-2 font-semibold text-accent hover:bg-accent-soft disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {busy ? "AI đang nghe…" : lang === "zh" ? "Chấm phát âm & thanh điệu bằng AI" : "Chấm phát âm bằng AI"}
          </button>
          {error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{error}</p>}
          {ai && <ShadowFeedbackView feedback={ai} />}
        </div>
      )}

      <div className="flex justify-between">
        <button type="button" onClick={() => go(i - 1)} disabled={i === 0} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 font-medium text-accent disabled:opacity-30">
          <ChevronLeft size={18} /> Câu trước
        </button>
        <button type="button" onClick={() => go(i + 1)} disabled={i >= list.length - 1} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 font-medium text-accent disabled:opacity-30">
          Câu sau <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
