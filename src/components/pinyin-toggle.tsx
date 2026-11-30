"use client";

import { useEffect, useSyncExternalStore } from "react";

const KEY = "wsl:pinyin";
const EVENT = "wsl-pinyin";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
function getSnapshot() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

/** Bật/tắt pinyin trên toàn trang (lưu lựa chọn trong trình duyệt). */
export function PinyinToggle() {
  const on = useSyncExternalStore(subscribe, getSnapshot, () => true);

  // Đồng bộ thuộc tính trên <html> để CSS ẩn/hiện .pinyin
  useEffect(() => {
    document.documentElement.dataset.pinyin = on ? "on" : "off";
  }, [on]);

  function toggle() {
    try {
      localStorage.setItem(KEY, on ? "off" : "on");
    } catch {
      /* bỏ qua */
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-sm font-medium print:hidden ${
        on ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card text-muted"
      }`}
    >
      Pinyin: {on ? "bật" : "tắt"}
    </button>
  );
}
