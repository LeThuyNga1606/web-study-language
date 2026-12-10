/**
 * Phiên âm hiện trong bài: pinyin trên đầu chữ Hán, IPA dưới câu tiếng Anh.
 * Chỉ dùng trong component máy chủ (pinyin-pro và từ điển IPA không gửi xuống trình duyệt).
 */
import { Fragment, type ReactNode } from "react";
import { pinyin } from "pinyin-pro";
import { sentenceIpa } from "@/lib/phonetics/ipa";
import { hanziRuns } from "@/lib/phonetics/hanzi";
import { RichText } from "./rich-text";

/** Đặt pinyin (ruby) lên các đoạn chữ Hán trong một đoạn chữ thường. */
function ruby(chunk: string, key: string): ReactNode {
  return (
    <Fragment key={key}>
      {hanziRuns(chunk).map((run, i) => {
        if (!run.annotate) return run.text;
        const syllables = pinyin(run.text, { type: "array" });
        return Array.from(run.text, (ch, k) => (
          <ruby key={`${i}-${k}`}>
            {ch}
            <rt className="pinyin">{syllables[k]}</rt>
          </ruby>
        ));
      })}
    </Fragment>
  );
}

/** Như RichText, nhưng khóa tiếng Trung thì chú pinyin lên chữ Hán. */
export function Annotated({ text, lang }: { text: string; lang: "en" | "zh" }) {
  return <RichText text={text} wrap={lang === "zh" ? ruby : undefined} />;
}

/** Dòng IPA dưới một câu tiếng Anh (không hiện nếu câu có lẫn tiếng Việt hoặc công thức). */
export function IpaLine({ text, lang }: { text: string; lang: "en" | "zh" }) {
  const ipa = lang === "en" ? sentenceIpa(text) : null;
  return ipa ? <span className="ipa mt-0.5 block font-sans text-sm font-normal not-italic text-muted">{ipa}</span> : null;
}
