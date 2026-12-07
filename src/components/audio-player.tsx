"use client";

import { useEffect, useRef, useState } from "react";
import { Gauge, Pause, Play, RotateCcw } from "lucide-react";
import { useVoiceSrc } from "@/lib/audio/use-voice";

/**
 * Trình phát bài nghe (plan.md F13, F16).
 * - Chế độ thi (`maxPlays` có giá trị): chỉ được nghe đúng số lần, không tua, không tạm dừng — như phòng thi.
 * - Chế độ học (`maxPlays` = null): nghe lại thoải mái, tua, đổi tốc độ.
 */
export function AudioPlayer({ src, maxPlays }: { src: string; maxPlays: number | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [plays, setPlays] = useState(0);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState(false);
  const url = useVoiceSrc(src);
  const strict = maxPlays !== null;
  const left = strict ? Math.max(0, maxPlays - plays) : Infinity;

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setDuration(a.duration || 0);
    const onEnd = () => {
      setPlaying(false);
      setTime(0);
    };
    const onErr = () => setError(true);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("ended", onEnd);
    a.addEventListener("error", onErr);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("error", onErr);
    };
  }, []);

  function toggle() {
    const a = ref.current;
    if (!a) return;
    if (playing) {
      if (strict) return; // phòng thi: không tạm dừng
      a.pause();
      setPlaying(false);
      return;
    }
    if (left <= 0) return;
    if (a.currentTime === 0 || a.ended) setPlays((p) => p + 1);
    a.playbackRate = rate;
    void a.play().then(
      () => setPlaying(true),
      () => setError(true),
    );
  }

  function seek(t: number) {
    if (strict || !ref.current) return;
    ref.current.currentTime = t;
  }

  function cycleRate() {
    const next = rate === 1 ? 0.85 : rate === 0.85 ? 0.7 : 1;
    setRate(next);
    if (ref.current) ref.current.playbackRate = next;
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-linear-to-r from-accent-soft to-card p-3 ring-1 ring-border">
      <audio ref={ref} src={url} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        disabled={error || (!playing && left <= 0) || (playing && strict)}
        aria-label={playing ? "Tạm dừng" : "Phát bài nghe"}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow transition hover:brightness-110 disabled:opacity-40"
      >
        {playing ? <Pause size={22} /> : <Play size={22} className="translate-x-0.5" />}
      </button>
      <div className="min-w-40 flex-1">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={time}
          onChange={(e) => seek(Number(e.target.value))}
          disabled={strict}
          aria-label="Vị trí bài nghe"
          className="w-full accent-[var(--accent)] disabled:opacity-70"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>
            {fmt(time)} / {duration ? fmt(duration) : "--:--"}
          </span>
          <span className={strict && left === 0 ? "font-semibold text-danger" : ""}>
            {error
              ? "Chưa có file audio"
              : strict
                ? left > 0
                  ? `Còn ${left} lần nghe · không tạm dừng/tua`
                  : "Đã hết lượt nghe"
                : "Chế độ học: nghe lại thoải mái"}
          </span>
        </div>
      </div>
      {!strict && (
        <div className="flex gap-1">
          <button type="button" onClick={cycleRate} title="Tốc độ" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-accent hover:bg-card">
            <Gauge size={16} /> {rate}x
          </button>
          <button type="button" onClick={() => seek(Math.max(0, time - 5))} title="Lùi 5 giây" className="rounded-lg px-2 py-1 text-accent hover:bg-card">
            <RotateCcw size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
