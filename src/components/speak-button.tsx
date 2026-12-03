"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { SPEAK_HELP, speakText, type SpeakFailure } from "@/lib/speech/speak";

const VOICE_LANG = { en: "en-GB", zh: "zh-CN" } as const;

/**
 * Đọc to bằng giọng máy của trình duyệt (Web Speech API, miễn phí).
 * Nếu điện thoại không đọc được thì hiện hướng dẫn thay vì im lặng.
 */
export function SpeakButton({ text, lang, size = 16 }: { text: string; lang: "en" | "zh"; size?: number }) {
  const [failure, setFailure] = useState<SpeakFailure | null>(null);
  const [playing, setPlaying] = useState(false); // bật ngay khi bấm để người dùng biết đã nhận lệnh

  // Danh sách giọng trên điện thoại nạp trễ → gọi sớm để lần bấm đầu đã có giọng
  useEffect(() => {
    window.speechSynthesis?.getVoices();
  }, []);

  useEffect(() => {
    if (!failure) return;
    const t = window.setTimeout(() => setFailure(null), 9000);
    return () => window.clearTimeout(t);
  }, [failure]);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setFailure(null);
          setPlaying(true);
          speakText(text, VOICE_LANG[lang], lang === "zh" ? 0.85 : 0.95, setFailure, () => setPlaying(false));
        }}
        title="Nghe đọc"
        aria-label="Nghe đọc"
        data-playing={playing}
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full p-2 transition active:scale-90 print:hidden ${
          playing ? "bg-accent text-accent-foreground" : "text-accent hover:bg-accent-soft"
        }`}
      >
        {playing && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:hidden" />}
        <Volume2 size={size} className={`relative ${playing ? "animate-pulse motion-reduce:animate-none" : ""}`} />
      </button>
      {failure && (
        <span
          role="alert"
          className="fixed inset-x-4 bottom-20 z-50 rounded-xl border-2 border-warn bg-warn-soft px-4 py-3 text-sm font-medium text-warn shadow-lg md:bottom-6 md:left-auto md:max-w-sm"
        >
          {SPEAK_HELP[failure]}
        </span>
      )}
    </>
  );
}
