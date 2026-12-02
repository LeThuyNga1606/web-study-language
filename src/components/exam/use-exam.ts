"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Đồng hồ đếm ngược theo MỐC THỜI GIAN THẬT (deadline, ms) — mở lại trang vẫn đúng giờ còn lại.
 * `onExpire` gọi đúng 1 lần khi hết giờ. deadline = null → không có đồng hồ.
 */
export function useCountdown(deadline: number | null, onExpire?: () => void) {
  const [left, setLeft] = useState<number | null>(null); // đặt ngay trong effect bên dưới (không gọi Date.now lúc render)
  const expireRef = useRef(onExpire);
  const firedRef = useRef(false);
  useEffect(() => {
    expireRef.current = onExpire;
  });
  useEffect(() => {
    firedRef.current = false;
    if (deadline === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0 && !firedRef.current) {
        firedRef.current = true;
        expireRef.current?.();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline === null ? null : left;
}

export const clock = (s: number) => `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(Math.floor(s / 3600) ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;

/**
 * Gom các thay đổi đáp án rồi ghi vào kho sau 1.5 giây (tránh ghi cả kho dữ liệu mỗi lần gõ phím).
 * `flush()` ghi ngay (gọi trước khi nộp phần / khi rời trang).
 */
export function useBufferedAnswers(commit: (patch: Record<string, unknown>) => void) {
  const buf = useRef<Record<string, unknown>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  });

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (Object.keys(buf.current).length) {
      const patch = buf.current;
      buf.current = {};
      commitRef.current(patch);
    }
  }, []);

  const set = useCallback(
    (key: string, value: unknown) => {
      buf.current[key] = value;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1500);
    },
    [flush],
  );

  // Ghi nốt khi rời trang / đóng tab / ẩn tab
  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  return { set, flush };
}
