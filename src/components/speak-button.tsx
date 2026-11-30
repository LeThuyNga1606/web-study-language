"use client";

import { Volume2 } from "lucide-react";

const VOICE_LANG = { en: "en-GB", zh: "zh-CN" } as const;

/**
 * Đọc to bằng giọng máy của trình duyệt (Web Speech API, miễn phí).
 * GĐ 3 sẽ thay bằng audio TTS chất lượng cao tạo sẵn (plan.md mục 8.1).
 */
export function SpeakButton({ text, lang, size = 16 }: { text: string; lang: "en" | "zh"; size?: number }) {
  function speak() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = VOICE_LANG[lang];
    u.rate = lang === "zh" ? 0.85 : 0.95;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(VOICE_LANG[lang]));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  }
  return (
    <button
      type="button"
      onClick={speak}
      title="Nghe đọc"
      aria-label="Nghe đọc"
      className="inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-accent hover:bg-accent-soft print:hidden"
    >
      <Volume2 size={size} />
    </button>
  );
}
