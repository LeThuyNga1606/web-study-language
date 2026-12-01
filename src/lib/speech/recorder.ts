"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Ghi âm bằng MediaRecorder (plan.md F14). Định dạng tự chọn theo trình duyệt:
 * Chrome/Edge/Android → audio/webm (opus); Safari/iPhone → audio/mp4 (aac). Gemini nhận được cả hai.
 */
const CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

export function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m));
}

export type RecorderState = "idle" | "requesting" | "recording" | "done" | "error";
export type Recording = { blob: Blob; url: string; mime: string; seconds: number };

/**
 * @param maxSeconds thời lượng tối đa mặc định (tự dừng)
 * @param onDone gọi khi một lần ghi kết thúc (dùng để tự chuyển câu trong phiên thi nói)
 */
export function useRecorder(maxSeconds = 300, onDone?: (r: Recording) => void) {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0); // 0–1, mức âm lượng để vẽ thanh sóng
  const [recording, setRecording] = useState<Recording | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const cleanup = useRef<() => void>(() => {});
  const startedAt = useRef(0);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const stop = useCallback(() => {
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }, []);

  const start = useCallback(async (limitSeconds?: number) => {
    const limit = limitSeconds ?? maxSeconds;
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("error");
      setError("Trình duyệt này không hỗ trợ ghi âm. Hãy dùng Chrome, Edge hoặc Safari mới.");
      return;
    }
    setState("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState("error");
      setError("Chưa được cấp quyền micro. Bấm biểu tượng 🔒 trên thanh địa chỉ để cho phép micro rồi thử lại.");
      return;
    }
    const mime = pickMime();
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);

    // Đo âm lượng để hiển thị (người học biết micro đang nhận tiếng)
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let raf = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
      setLevel(peak);
      const secs = (performance.now() - startedAt.current) / 1000;
      setElapsed(secs);
      if (secs >= limit && mr.state !== "inactive") mr.stop();
      raf = requestAnimationFrame(tick);
    };

    cleanup.current = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    };
    mr.onstop = () => {
      cleanup.current();
      const type = mr.mimeType || mime || "audio/webm";
      const blob = new Blob(chunks, { type });
      const seconds = Math.round((performance.now() - startedAt.current) / 100) / 10;
      const done = { blob, url: URL.createObjectURL(blob), mime: type, seconds };
      setRecording((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return done;
      });
      onDoneRef.current?.(done);
      setLevel(0);
      setState("done");
    };
    rec.current = mr;
    startedAt.current = performance.now();
    mr.start(1000);
    setElapsed(0);
    setState("recording");
    raf = requestAnimationFrame(tick);
  }, [maxSeconds]);

  const reset = useCallback(() => {
    setRecording((old) => {
      if (old) URL.revokeObjectURL(old.url);
      return null;
    });
    setElapsed(0);
    setState("idle");
  }, []);

  useEffect(() => () => cleanup.current(), []);

  return { state, error, elapsed, level, recording, start, stop, reset };
}
