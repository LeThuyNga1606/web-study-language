"use client";

import { Mic, RotateCcw, Square } from "lucide-react";
import type { useRecorder } from "@/lib/speech/recorder";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Nút ghi âm + thanh âm lượng + nghe lại (dùng với hook useRecorder). */
export function RecorderControl({
  r,
  maxSeconds,
  allowRetry = true,
  label = "Bấm để ghi âm",
}: {
  r: ReturnType<typeof useRecorder>;
  maxSeconds: number;
  allowRetry?: boolean;
  label?: string;
}) {
  const recording = r.state === "recording";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {recording ? (
          <button
            type="button"
            onClick={r.stop}
            aria-label="Dừng ghi âm"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-danger text-white shadow-lg ring-4 ring-danger/25 transition hover:brightness-110"
          >
            <Square size={22} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void r.start()}
            disabled={r.state === "requesting" || (r.state === "done" && !allowRetry)}
            aria-label="Bắt đầu ghi âm"
            className="flex h-14 w-14 items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-white shadow-lg transition hover:brightness-110 disabled:opacity-40"
          >
            {r.state === "done" ? <RotateCcw size={22} /> : <Mic size={24} />}
          </button>
        )}
        <div className="min-w-40 flex-1">
          <div className="flex items-center justify-between text-sm">
            <span className={recording ? "font-semibold text-danger" : "text-muted"}>
              {recording ? "● Đang ghi âm…" : r.state === "requesting" ? "Đang xin quyền micro…" : r.state === "done" ? "Đã ghi xong — nghe lại bên dưới" : label}
            </span>
            <span className="font-mono text-muted">
              {fmt(r.elapsed)} / {fmt(maxSeconds)}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-accent-soft">
            <div
              className={`h-full rounded-full transition-[width] duration-75 ${recording ? "bg-danger" : "bg-accent"}`}
              style={{ width: `${recording ? Math.min(100, 8 + r.level * 140) : (r.elapsed / maxSeconds) * 100}%` }}
            />
          </div>
        </div>
      </div>
      {r.error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{r.error}</p>}
      {r.recording && !recording && <audio controls src={r.recording.url} className="w-full" />}
    </div>
  );
}
