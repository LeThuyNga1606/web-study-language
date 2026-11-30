"use client";

import { useEffect } from "react";
import { startSync } from "@/lib/sync/client";
import { addStudySeconds } from "@/lib/store/actions";

/** Chạy 1 lần ở gốc: đồng bộ Supabase (nếu đã cấu hình) + service worker cho PWA (F20). */
export function AppRuntime() {
  useEffect(() => startSync(), []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      /* trình duyệt không hỗ trợ / bị chặn — web vẫn chạy bình thường */
    });
  }, []);

  return null;
}

/**
 * Đếm thời gian học của một khóa (streak, số phút/ngày trên dashboard).
 * Chỉ tính khi tab đang hiển thị và có thao tác trong 2 phút gần nhất; ghi lại mỗi 30 giây.
 */
export function StudyTimer({ courseId }: { courseId: string }) {
  useEffect(() => {
    let lastActive = Date.now();
    let pending = 0;
    const bump = () => (lastActive = Date.now());
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const tick = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastActive < 120_000) pending += 5;
      if (pending >= 30) {
        addStudySeconds(courseId, pending);
        pending = 0;
      }
    }, 5_000);
    const flush = () => {
      if (pending > 0) addStudySeconds(courseId, pending);
      pending = 0;
    };
    document.addEventListener("visibilitychange", flush);
    return () => {
      flush();
      clearInterval(tick);
      events.forEach((e) => window.removeEventListener(e, bump));
      document.removeEventListener("visibilitychange", flush);
    };
  }, [courseId]);
  return null;
}
