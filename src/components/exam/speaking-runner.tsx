"use client";

import { useRef, useState } from "react";
import { Mic, Play, Square, Volume2 } from "lucide-react";
import type { MockSection } from "@/lib/content/load";
import { useRecorder } from "@/lib/speech/recorder";
import { segmentsFor } from "../speaking/speaking-session";
import { useLesson } from "../lesson-context";

export type SpeakingClip = { partId: string; partName: string; question: string; blob: Blob; seconds: number };

type Flat = { partId: string; partName: string; seg: ReturnType<typeof segmentsFor>[number]; intro: boolean };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

/**
 * Phần Nói của bài thi thử: chạy liền các phần (Part 1 → 2 → 3). Giám khảo (giọng máy) đọc câu hỏi,
 * có thời gian chuẩn bị, tự ghi âm và tự dừng theo giờ. Không có chấm ngay — kết quả chấm ở báo cáo.
 */
export function SpeakingRunner({ section, onFinish, onSkip }: { section: MockSection; onFinish: (clips: SpeakingClip[]) => void; onSkip: () => void }) {
  const { lang } = useLesson();
  const flat: Flat[] = section.parts.flatMap((p) => {
    const t = p.questions[0];
    if (!t || t.type !== "open_speaking") return [];
    return segmentsFor(t).map((seg, i) => ({ partId: p.id, partName: p.name, seg, intro: i === 0 }));
  });

  const [phase, setPhase] = useState<"ready" | "say" | "prep" | "record">("ready");
  const [idx, setIdx] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const clips = useRef<SpeakingClip[]>([]);
  const idxRef = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const r = useRecorder(300, (rec) => {
    const f = flat[idxRef.current];
    clips.current.push({ partId: f.partId, partName: f.partName, question: f.seg.question, blob: rec.blob, seconds: rec.seconds });
    if (idxRef.current + 1 < flat.length) run(idxRef.current + 1);
    else onFinish(clips.current);
  });

  const clear = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  function countdownThen(seconds: number, then: () => void) {
    clear();
    setCountdown(seconds);
    const end = Date.now() + seconds * 1000;
    timer.current = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000);
      setCountdown(left);
      if (left <= 0) {
        clear();
        then();
      }
    }, 250);
  }
  function record(i: number) {
    setPhase("record");
    void r.start(flat[i].seg.seconds);
    countdownThen(flat[i].seg.seconds, () => {});
  }
  function run(i: number) {
    idxRef.current = i;
    setIdx(i);
    const { seg } = flat[i];
    const after = () => (seg.prep > 0 ? (setPhase("prep"), countdownThen(seg.prep, () => record(i))) : record(i));
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setPhase("say");
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(seg.say);
      u.lang = lang === "zh" ? "zh-CN" : "en-GB";
      u.rate = 0.95;
      let done = false;
      const next = () => {
        if (!done) {
          done = true;
          after();
        }
      };
      u.onend = next;
      u.onerror = next;
      window.speechSynthesis.speak(u);
      setTimeout(next, Math.max(4000, seg.say.length * 90));
    } else after();
  }

  const cur = flat[idx];
  if (!flat.length)
    return (
      <p className="text-muted">
        Phần Nói chưa có đề. <button type="button" onClick={onSkip} className="font-semibold text-accent">Bỏ qua</button>
      </p>
    );

  return (
    <div className="space-y-4">
      {phase === "ready" ? (
        <section className="space-y-3 rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
          <p className="font-semibold">Phần Nói gồm {section.parts.length} phần, {flat.length} lượt nói.</p>
          <p className="text-sm text-muted">Giám khảo (giọng máy) đọc câu hỏi, bạn có thời gian chuẩn bị rồi hệ thống tự ghi âm và tự dừng khi hết giờ. Hãy kiểm tra micro và tai nghe.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run(0)} className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-5 py-3 font-semibold text-white shadow">
              <Play size={18} /> Bắt đầu phần Nói
            </button>
            <button type="button" onClick={onSkip} className="rounded-xl border-2 border-border px-4 py-2 font-semibold">
              Bỏ qua phần Nói (không chấm)
            </button>
          </div>
          {r.error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{r.error}</p>}
        </section>
      ) : (
        <section className="space-y-3 rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
          <p className="text-sm font-semibold text-muted">
            {cur.partName} · lượt {idx + 1}/{flat.length}
          </p>
          <p lang={lang} className="text-lg font-semibold">
            {cur.seg.question}
          </p>
          {phase === "say" && (
            <p className="inline-flex items-center gap-2 text-accent">
              <Volume2 size={18} className="animate-pulse" /> Giám khảo đang hỏi…
            </p>
          )}
          {phase === "prep" && (
            <div className="rounded-xl bg-warn-soft p-4">
              <p className="font-semibold text-warn">Chuẩn bị: {fmt(countdown)}</p>
              <p className="text-sm">Ghi nhanh từ khóa ra giấy. Hết giờ sẽ tự ghi âm.</p>
              <button type="button" onClick={() => (clear(), record(idx))} className="mt-2 text-sm font-semibold text-accent hover:underline">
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
              <button type="button" onClick={() => (clear(), r.stop())} className="inline-flex items-center gap-1 rounded-xl bg-card px-3 py-2 text-sm font-semibold ring-1 ring-border">
                <Square size={14} fill="currentColor" /> Xong câu này
              </button>
            </div>
          )}
          {r.error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{r.error}</p>}
        </section>
      )}
    </div>
  );
}
