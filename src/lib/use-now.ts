"use client";

import { useSyncExternalStore } from "react";

/**
 * Thời điểm hiện tại, cập nhật mỗi 20 giây — chỉ có ở trình duyệt (null khi dựng sẵn trên server,
 * vì Next 16 không cho dùng `new Date()` lúc prerender).
 */
let current: Date | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

export function refreshNow() {
  current = new Date();
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!timer) timer = setInterval(refreshNow, 20_000);
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNow(): Date | null {
  return useSyncExternalStore(
    subscribe,
    () => (current ??= new Date()),
    () => null,
  );
}
