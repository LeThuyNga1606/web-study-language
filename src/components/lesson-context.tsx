"use client";

import { createContext, Fragment, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { VocabItem } from "@/schemas/course";
import type { TheoryIndexEntry } from "@/lib/content/load";
import { SpeakButton } from "./speak-button";
import { RichText } from "./rich-text";

/**
 * Ngữ cảnh của một bài học (dùng chung cho các trang con):
 * khóa, ngôn ngữ, từ vựng (để bấm vào từ tra nghĩa — F04), bảng tra lý thuyết (để link "Xem lại" — F08).
 */
type LessonCtx = {
  course: string;
  courseId: string;
  lessonId: string; // "" khi dùng ngoài một bài học (sổ lỗi sai, sổ tay ngữ pháp…)
  lang: "en" | "zh";
  vocab: VocabItem[];
  theory: Record<string, TheoryIndexEntry>;
  showWord: (v: VocabItem) => void;
};

const Ctx = createContext<LessonCtx | null>(null);

export function useLesson() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLesson phải nằm trong <LessonProvider>");
  return c;
}

export function LessonProvider({
  children,
  ...value
}: Omit<LessonCtx, "showWord"> & { children: ReactNode }) {
  const [word, setWord] = useState<VocabItem | null>(null);
  const ctx = useMemo(() => ({ ...value, showWord: setWord }), [value]);

  useEffect(() => {
    if (!word) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setWord(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [word]);

  return (
    <Ctx.Provider value={ctx}>
      {children}
      {word && (
        <div
          role="dialog"
          aria-label={`Nghĩa của từ ${word.word}`}
          className="fixed inset-x-0 bottom-16 z-30 mx-auto max-w-lg px-3 md:bottom-6 print:hidden"
        >
          <div className="rounded-2xl border border-border bg-card p-4 shadow-xl ring-4 ring-accent-soft">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span lang={value.lang} className={`text-xl font-bold text-accent ${value.lang === "zh" ? "zh" : ""}`}>
                  {word.word}
                </span>
                <SpeakButton text={word.word} lang={value.lang} />
                <div className="text-sm text-muted">
                  {[word.ipa, word.pinyin, word.hanViet && `Hán Việt: ${word.hanViet}`, word.pos].filter(Boolean).join(" · ")}
                </div>
              </div>
              <button type="button" onClick={() => setWord(null)} aria-label="Đóng" className="rounded-full p-1 text-muted hover:bg-accent-soft">
                <X size={18} />
              </button>
            </div>
            <p className="mt-2 font-medium">{word.meaning}</p>
            {word.example && (
              <p className="mt-1 text-sm">
                <span lang={value.lang} className={value.lang === "zh" ? "zh" : "italic"}>
                  {word.example}
                </span>
                {word.exampleTranslation && <span className="block text-muted">{word.exampleTranslation}</span>}
              </p>
            )}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

/**
 * Văn bản ngôn ngữ đích: hiển thị định dạng (**đậm**, _nghiêng_, chỗ trống) và gạch chân các từ
 * có trong danh sách từ vựng — bấm để xem nghĩa.
 * `plain`: chỉ định dạng, không gạch chân từ (dùng bên trong nút bấm như phương án trả lời).
 */
export function VocabText({ text, className = "", plain = false }: { text: string; className?: string; plain?: boolean }) {
  const { vocab, lang, showWord } = useLesson();

  const pattern = useMemo(() => {
    const words = vocab
      .map((v) => v.word.trim())
      .filter((w) => w.length > 1)
      .sort((a, b) => b.length - a.length)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!words.length) return null;
    return lang === "zh" ? new RegExp(`(${words.join("|")})`, "g") : new RegExp(`\\b(${words.join("|")})\\b`, "gi");
  }, [vocab, lang]);

  const wrap = (chunk: string, key: string) => {
    if (plain || !pattern) return chunk;
    const parts = chunk.split(pattern);
    return (
      <Fragment key={key}>
        {parts.map((part, i) => {
          if (i % 2 === 0) return part;
          const item = vocab.find((v) => v.word.toLowerCase() === part.toLowerCase());
          if (!item) return part;
          return (
            <button
              key={i}
              type="button"
              onClick={() => showWord(item)}
              className="cursor-help underline decoration-accent/60 decoration-dotted decoration-2 underline-offset-4 hover:bg-accent-soft"
            >
              {part}
            </button>
          );
        })}
      </Fragment>
    );
  };

  return <RichText text={text} className={className} wrap={wrap} />;
}
