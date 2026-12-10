import { AlertTriangle, ChevronDown, Lightbulb, Sparkles, Target } from "lucide-react";
import type { Example, TheoryPoint, VocabItem } from "@/schemas/course";
import { isGradable } from "@/lib/grading/objective";
import { RichText } from "./rich-text";
import { Annotated, IpaLine } from "./phonetic";
import { SpeakButton } from "./speak-button";
import { VocabText } from "./lesson-context";
import { QuickCheck } from "./questions/question-card";

type Lang = "en" | "zh";

/** Cho phép xuống dòng sau "/" (am/is/are) và giữ liền "V-ing", để ô bảng hẹp không cắt đôi từ. */
const breakable = (text: string) => text.replaceAll("/", "/\u200B").replaceAll("V-", "V\u2011");

const KIND_LABEL: Record<TheoryPoint["kind"], string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  skill: "Kỹ năng",
  strategy: "Chiến thuật",
  pronunciation: "Phát âm",
};

export function ExampleLine({ ex, lang }: { ex: Example; lang: Lang }) {
  return (
    <li className="rounded-xl bg-card px-4 py-3 ring-1 ring-border">
      {ex.pinyin && <p className="pinyin text-sm text-accent">{ex.pinyin}</p>}
      <div className="flex items-start gap-1">
        <p lang={lang} className={`flex-1 font-medium ${lang === "zh" ? "zh" : ""}`}>
          <VocabText text={ex.text} />
        </p>
        <SpeakButton text={ex.text} lang={lang} />
      </div>
      <IpaLine text={ex.text} lang={lang} />
      <p className="mt-0.5 text-sm text-muted">
        <RichText text={ex.translation} />
      </p>
      {ex.note && (
        <p className="mt-1 text-sm">
          <RichText text={ex.note} />
        </p>
      )}
    </li>
  );
}

function Block({ icon, title, tone = "accent", children }: { icon?: React.ReactNode; title: string; tone?: "accent" | "warn" | "success"; children: React.ReactNode }) {
  const tones = {
    accent: "bg-accent-soft/60 text-accent",
    warn: "bg-warn-soft text-warn",
    success: "bg-success-soft text-success",
  };
  return (
    <div className="mt-7">
      <h3 className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${tones[tone]}`}>
        {icon}
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

export function VocabList({ vocab, lang }: { vocab: VocabItem[]; lang: Lang }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {vocab.map((v) => (
        <li key={v.id} className="rounded-xl bg-card p-4 ring-1 ring-border">
          <div className="flex items-start justify-between gap-1">
            <div>
              {v.pinyin && <p className="pinyin text-sm text-accent">{v.pinyin}</p>}
              <p lang={lang} className={`font-semibold ${lang === "zh" ? "zh" : "text-lg"}`}>
                {v.word}
                {v.pos && <span className="ml-1.5 align-middle text-xs font-normal text-muted">({v.pos})</span>}
              </p>
              <p className="text-xs text-muted">{[v.ipa, v.hanViet && `Hán Việt: ${v.hanViet}`].filter(Boolean).join(" · ")}</p>
            </div>
            <SpeakButton text={v.word} lang={lang} />
          </div>
          <p className="mt-1 font-medium text-accent">{v.meaning}</p>
          {v.example && (
            <p className="mt-1 text-sm">
              <span lang={lang} className={lang === "zh" ? "zh" : "italic"}>
                {v.example}
              </span>
              {v.exampleTranslation && <span className="block text-muted">{v.exampleTranslation}</span>}
            </p>
          )}
          {v.collocations.length > 0 && (
            <p className="mt-1 text-xs">
              <span className="text-muted">Kết hợp: </span>
              <span lang={lang} className={lang === "zh" ? "zh" : ""}>
                {v.collocations.join(" · ")}
              </span>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function TheoryArticle({ t, lang, vocab, index }: { t: TheoryPoint; lang: Lang; vocab?: VocabItem[]; index: number }) {
  const quiz = t.quiz.filter(isGradable);
  return (
    <article id={t.anchor} className="rounded-2xl border border-border bg-card shadow-sm">
      {/* thu gọn được để trang không quá dài; mở sẵn điểm đầu tiên */}
      <details data-theory open={index === 1} className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-5 md:px-7 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">
              {index}. {KIND_LABEL[t.kind]}
              {t.group ? ` · ${t.group}` : ""}
            </p>
            <h2 className="mt-1 text-xl font-bold md:text-2xl">{t.title}</h2>
            <p className="mt-1.5 text-sm text-muted group-open:hidden">
              <RichText text={t.summary} />
            </p>
          </div>
          <ChevronDown size={22} className="mt-1 shrink-0 text-accent transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5 md:px-7 md:pb-7">
      {t.intro && (
        <p className="mt-3">
          <Annotated text={t.intro} lang={lang} />
        </p>
      )}

      {t.forms.length > 0 && (
        <Block icon={<Sparkles size={14} />} title="Cấu trúc">
          <ul className="flex flex-col gap-2.5">
            {t.forms.map((f, i) => (
              <li key={i} className="rounded-xl border-l-4 border-accent bg-accent-soft/50 px-4 py-2.5">
                {f.label && <span className="block text-xs font-semibold text-muted">{f.label}</span>}
                {/* nhiều mẫu câu viết chung bằng " · " → mỗi mẫu một dòng */}
                {f.pattern.split(/\s+·\s+/).map((line, k) => (
                  <span key={k} lang={lang} className={`grammar-pattern block font-medium ${k === 0 ? "mt-1" : "mt-2 border-t border-border pt-2"}`}>
                    <Annotated text={line} lang={lang} />
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </Block>
      )}

      {t.usage.length > 0 && (
        <Block title="Khi nào dùng">
          <ul className="list-disc space-y-2 pl-5 marker:text-accent">
            {t.usage.map((u, i) => (
              <li key={i}>
                <Annotated text={u} lang={lang} />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {t.examples.length > 0 && (
        <Block title="Ví dụ">
          <ul className="flex flex-col gap-2.5">
            {t.examples.map((ex, i) => (
              <ExampleLine key={i} ex={ex} lang={lang} />
            ))}
          </ul>
        </Block>
      )}

      {t.kind === "vocabulary" && vocab && vocab.length > 0 && (
        <Block title={`Danh sách từ vựng (${vocab.length} từ) — bấm 🔊 để nghe`}>
          <VocabList vocab={vocab} lang={lang} />
        </Block>
      )}

      {t.tables.length > 0 && (
        <Block title="Bảng so sánh">
          <div className="flex flex-col gap-4">
            {t.tables.map((table, i) => (
              <figure key={i}>
                <figcaption className="mb-1.5 font-semibold">
                  <Annotated text={table.title} lang={lang} />
                </figcaption>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full border-collapse text-left text-[13px] break-words sm:text-sm">
                    <thead className="bg-accent-soft">
                      <tr>
                        {table.columns.map((c, k) => (
                          <th key={k} scope="col" className="border-l border-border px-2 py-2 align-top sm:px-2.5 font-bold first:border-l-0">
                            <Annotated text={c} lang={lang} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, r) => (
                        <tr key={r} className="border-t border-border even:bg-accent-soft/30">
                          {row.map((cell, k) =>
                            k === 0 ? (
                              <th key={k} scope="row" className="w-1/5 px-2 py-2 sm:px-2.5 align-top font-semibold text-accent">
                                <Annotated text={breakable(cell)} lang={lang} />
                              </th>
                            ) : (
                              <td key={k} className="border-l border-border px-2 py-2 align-top sm:px-2.5">
                                <Annotated text={breakable(cell)} lang={lang} />
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            ))}
          </div>
        </Block>
      )}

      {t.contrasts.length > 0 && (
        <Block title="Phân biệt">
          <div className="grid gap-3 sm:grid-cols-2">
            {t.contrasts.map((c, i) => (
              <div key={i} className="rounded-xl bg-accent-soft/50 p-4">
                <p className="font-semibold">
                  <Annotated text={c.title} lang={lang} />
                </p>
                <p className="mt-1.5 text-sm">
                  <Annotated text={c.text} lang={lang} />
                </p>
              </div>
            ))}
          </div>
        </Block>
      )}

      {t.commonErrors.length > 0 && (
        <Block icon={<AlertTriangle size={14} />} title="Lỗi người Việt hay mắc" tone="warn">
          <ul className="flex flex-col gap-3">
            {t.commonErrors.map((e, i) => (
              <li key={i} className="space-y-1.5 rounded-xl bg-card p-4 ring-1 ring-border">
                <p lang={lang} className={`flex gap-2 ${lang === "zh" ? "zh" : ""}`}>
                  <span className="shrink-0 font-bold text-danger">✗</span>
                  <span className="text-danger">
                    <Annotated text={e.wrong} lang={lang} />
                  </span>
                </p>
                <p lang={lang} className={`flex gap-2 ${lang === "zh" ? "zh" : ""}`}>
                  <span className="shrink-0 font-bold text-success">✓</span>
                  <span className="font-medium text-success">
                    <Annotated text={e.right} lang={lang} />
                    <IpaLine text={e.right} lang={lang} />
                  </span>
                </p>
                <p className="text-sm text-muted">
                  <Annotated text={e.explain} lang={lang} />
                </p>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {t.examTip && (
        <Block icon={<Target size={14} />} title="Trong đề thi" tone="success">
          <p>
            <Annotated text={t.examTip} lang={lang} />
          </p>
        </Block>
      )}

      {t.scoringPhrases.length > 0 && (
        <Block icon={<Lightbulb size={14} />} title="Mẫu câu ghi điểm">
          <ul className="flex flex-col gap-2">
            {t.scoringPhrases.map((s, i) => (
              <li key={i} lang={lang} className={`rounded-lg bg-accent-soft/50 px-4 py-2 ${lang === "zh" ? "zh" : "italic"}`}>
                <Annotated text={s} lang={lang} />
                <IpaLine text={s} lang={lang} />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {quiz.length > 0 && (
        <Block title={`Kiểm tra nhanh (${quiz.length} câu)`}>
          <div className="flex flex-col gap-4">
            {quiz.map((q, i) => (
              <QuickCheck key={q.id} q={q} index={i + 1} />
            ))}
          </div>
        </Block>
      )}
        </div>
      </details>
    </article>
  );
}
