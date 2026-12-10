import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { IPA_GROUPS, IPA_RULES, PINYIN_GROUPS, PINYIN_RULES } from "@/lib/phonetics/charts";
import { PageHeader } from "@/components/ui";
import { SpeakButton } from "@/components/speak-button";

export const metadata: Metadata = { title: "Bảng phát âm" };

/** Bảng IPA (VSTEP) / Pinyin (HSK): bấm loa để nghe từ ví dụ của từng âm. */
export default function PronunciationPage(props: PageProps<"/[course]/pronunciation">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <PronunciationContent {...props} />
    </Suspense>
  );
}

async function PronunciationContent({ params }: PageProps<"/[course]/pronunciation">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const lang = COURSES[course].lang;
  const zh = lang === "zh";
  const groups = zh ? PINYIN_GROUPS : IPA_GROUPS;
  const rules = zh ? PINYIN_RULES : IPA_RULES;

  return (
    <>
      <PageHeader
        title={zh ? "Bảng Pinyin" : "Bảng IPA"}
        subtitle={`${zh ? "Thanh điệu, thanh mẫu, vận mẫu" : "44 âm tiếng Anh (giọng Anh chuẩn)"}. Bấm loa để nghe từ ví dụ bằng giọng có sẵn của máy.`}
      />
      <div className="flex flex-col gap-8">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="text-lg font-bold">{g.title}</h2>
            {g.note && <p className="mt-1 text-sm text-muted">{g.note}</p>}
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {g.sounds.map((x) => (
                <li key={x.symbol} className="rounded-2xl border border-border bg-card p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-1">
                    <p className="min-w-0 text-2xl font-bold break-words text-accent">{zh ? x.symbol : `/${x.symbol}/`}</p>
                    <SpeakButton text={x.word} lang={lang} size={18} />
                  </div>
                  <p className="mt-1">
                    <span lang={lang} className={`font-semibold ${zh ? "zh" : ""}`}>
                      {x.word}
                    </span>{" "}
                    <span className="text-sm text-muted">{x.wordSound}</span>
                  </p>
                  <p className="text-sm text-muted">{x.meaning}</p>
                  {x.tip && <p className="mt-1 text-xs">{x.tip}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {rules.map((r) => (
          <section key={r.title}>
            <h2 className="mb-2 text-lg font-bold">{r.title}</h2>
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full border-collapse text-left text-[13px] sm:text-sm">
                <thead className="bg-accent-soft">
                  <tr>
                    {r.columns.map((c) => (
                      <th key={c} scope="col" className="px-2.5 py-2 font-bold">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row, i) => (
                    <tr key={i} className="border-t border-border">
                      {row.map((cell, k) => (
                        <td key={k} className="px-2.5 py-2 align-top whitespace-pre-line">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
