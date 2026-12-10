"use client";

import { useEffect, useSyncExternalStore } from "react";

const EVENT = "wsl-phonetic";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** Bật/tắt một loại phiên âm trên toàn trang (lưu lựa chọn trong trình duyệt). */
function PhoneticToggle({ kind, label, onDark }: { kind: "pinyin" | "ipa"; label: string; onDark?: boolean }) {
  const key = `wsl:${kind}`;
  const on = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) !== "off";
      } catch {
        return true;
      }
    },
    () => true,
  );

  // Đồng bộ thuộc tính trên <html> để CSS ẩn/hiện .pinyin / .ipa
  useEffect(() => {
    document.documentElement.dataset[kind] = on ? "on" : "off";
  }, [kind, on]);

  function toggle() {
    try {
      localStorage.setItem(key, on ? "off" : "on");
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
        on ? (onDark ? "border-white bg-white text-accent" : "border-accent bg-accent text-accent-foreground") : "border-border bg-card text-muted"
      }`}
    >
      {label}: {on ? "bật" : "tắt"}
    </button>
  );
}

export function PinyinToggle({ onDark }: { onDark?: boolean }) {
  return <PhoneticToggle kind="pinyin" label="Pinyin" onDark={onDark} />;
}

export function IpaToggle({ onDark }: { onDark?: boolean }) {
  return <PhoneticToggle kind="ipa" label="IPA" onDark={onDark} />;
}
