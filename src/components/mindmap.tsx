/** Sơ đồ tư duy tổng hợp một bài: chủ đề ở gốc, mỗi nhánh một màu (xếp dọc trên điện thoại, 2 cột trên máy tính). */
import type { Mindmap, VocabItem } from "@/schemas/course";
import { stripMarkup } from "./rich-text";
import { Annotated } from "./phonetic";

const COLORS = ["#0284c7", "#db2777", "#16a34a", "#d97706", "#7c3aed", "#e11d48"];

export function LessonMindmap({ map, vocab, lang }: { map: Mindmap; vocab: VocabItem[]; lang: "en" | "zh" }) {
  // child trùng một từ vựng của bài → hiện thêm IPA (tiếng Trung đã có pinyin trên đầu chữ)
  const ipa = new Map(vocab.filter((v) => v.ipa).map((v) => [v.word.toLowerCase(), v.ipa!]));
  return (
    <section id="so-do-tu-duy" aria-label="Sơ đồ tư duy" className="rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
      <h2 className="text-xl font-bold">🧠 Sơ đồ tư duy của bài</h2>
      <div className="mt-4 flex justify-center">
        <p className="rounded-full bg-linear-to-r from-accent to-accent-2 px-6 py-2.5 text-center text-lg font-bold text-white shadow">
          <Annotated text={map.center} lang={lang} />
        </p>
      </div>
      <div aria-hidden className="mx-auto h-4 w-0.5 bg-border" />
      <ul className="grid gap-4 border-t-2 border-border pt-4 md:grid-cols-2">
        {map.branches.map((b, i) => {
          const color = COLORS[i % COLORS.length];
          return (
            <li key={i} className="min-w-0">
              <p className="inline-block rounded-full px-4 py-1.5 font-semibold text-white" style={{ background: color }}>
                <Annotated text={b.label} lang={lang} />
              </p>
              <ul className="ml-4 border-l-2 pt-2" style={{ borderColor: color }}>
                {b.nodes.map((n, k) => (
                  <li key={k} className="relative py-1.5 pl-5">
                    <span aria-hidden className="absolute left-0 top-5 h-0.5 w-3.5" style={{ background: color }} />
                    <p className="font-medium">
                      <Annotated text={n.text} lang={lang} />
                    </p>
                    {n.children.length > 0 && (
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {n.children.map((c, j) => {
                          const sound = ipa.get(stripMarkup(c).toLowerCase());
                          return (
                            <li key={j} className="max-w-full rounded-lg border px-2.5 py-1 text-sm break-words" style={{ borderColor: `${color}55`, background: `${color}0d` }}>
                              <Annotated text={c} lang={lang} />
                              {sound && <span className="ipa ml-1.5 text-xs text-muted">{sound}</span>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
