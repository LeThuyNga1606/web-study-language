import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getCourse, getLesson } from "@/lib/content";
import type { Question } from "@/schemas/question";
import { CompleteStepButton } from "@/components/lesson-progress";
import { PersonalSummary, PrintButton } from "@/components/lesson-summary-client";
import { RichText, stripMarkup } from "@/components/rich-text";
import { SpeakButton } from "@/components/speak-button";

export const metadata: Metadata = { title: "Tổng kết" };

/** Đoạn văn ngắn đại diện cho câu hỏi (để liệt kê câu sai). */
function questionSnippets(qs: Question[]): Record<string, string> {
  const out: Record<string, string> = {};
  const cut = (raw: string) => {
    const s = stripMarkup(raw);
    return s.length > 110 ? `${s.slice(0, 107)}…` : s;
  };
  for (const q of qs) {
    if ("prompt" in q && typeof q.prompt === "string") out[q.id] = cut(q.prompt);
    else if (q.type === "true_false") out[q.id] = cut(q.statement);
    else if (q.type === "reorder") out[q.id] = cut(q.tokens.join(" / "));
    else if (q.type === "passage_sentence_fill") out[q.id] = cut(q.passage);
    if ("questions" in q) for (const s of q.questions) out[s.id] = cut(s.prompt);
  }
  return out;
}

/** Bước 4: Tổng kết cuối bài (F10). In ra ~1–2 trang A4. */
export default function SummaryPage(props: PageProps<"/[course]/learn/[lesson]/summary">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <SummaryPageContent {...props} />
    </Suspense>
  );
}

async function SummaryPageContent({ params }: PageProps<"/[course]/learn/[lesson]/summary">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bundle] = await Promise.all([getCourse(course), getLesson(course, lessonId)]);
  if (!bundle) notFound();
  const { lesson, theory, exercises } = bundle;
  const lang = info.language;
  const zh = lang === "zh" ? "zh" : "";

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Điểm chính cần nhớ</h2>
          <PrintButton />
        </div>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {lesson.summary.keyPoints.map((k, i) => (
            <li key={i}>
              <RichText text={k} />
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-bold">Lý thuyết trong bài</h2>
        <dl className="mt-2 flex flex-col gap-2">
          {theory.map((t) => (
            <div key={t.id} className="rounded-xl bg-accent-soft/50 px-3 py-2">
              <dt className="font-semibold text-accent">{t.title}</dt>
              <dd className="text-sm">
                <RichText text={t.summary} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {lesson.summary.phrases.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Mẫu câu hữu ích</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {lesson.summary.phrases.map((p, i) => (
              <li key={i} className="flex items-start gap-1 border-b border-border pb-2 last:border-0">
                <div className="flex-1">
                  {p.pinyin && <p className="pinyin text-sm text-accent">{p.pinyin}</p>}
                  <p lang={lang} className={`font-medium ${zh}`}>
                    {p.text}
                  </p>
                  <p className="text-sm text-muted">{p.translation}</p>
                </div>
                <SpeakButton text={p.text} lang={lang} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {lesson.vocab.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Từ vựng ({lesson.vocab.length})</h2>
          <table className="mt-2 w-full text-sm">
            <tbody>
              {lesson.vocab.map((v) => (
                <tr key={v.id} className="border-b border-border last:border-0">
                  <td className="py-1.5 pr-3 align-top">
                    <span lang={lang} className={`font-semibold ${zh}`}>
                      {v.word}
                    </span>
                    <span className="block text-xs text-muted">{v.pinyin ?? v.ipa}</span>
                  </td>
                  <td className="py-1.5 align-top">{v.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <PersonalSummary questionText={questionSnippets([...exercises, ...theory.flatMap((t) => t.quiz)])} />

      <div className="flex justify-center py-4">
        <CompleteStepButton courseId={COURSES[course].id} lessonId={lessonId} step="summary" href={`/${course}/learn`}>
          Hoàn thành bài học ✓
        </CompleteStepButton>
      </div>
    </div>
  );
}
