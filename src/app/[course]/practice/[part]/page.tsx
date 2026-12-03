import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getBank, getPracticeParts } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { PracticeSets } from "@/components/practice-sets";
import { pickSet } from "@/lib/content/load";
import { PartGuideView } from "@/components/part-guide";
import { WritingPractice } from "@/components/writing-room";
import { SpeakingPractice } from "@/components/speaking/speaking-session";
import { SentencePractice, type SentenceTask } from "@/components/sentence-practice";
import { isSpeakingTask } from "@/lib/speech/segments";
import type { Question } from "@/schemas/question";

export async function generateStaticParams({ params }: { params: { course: string } }) {
  if (!isCourseSlug(params.course)) return [];
  return (await getPracticeParts(params.course)).map((p) => ({ part: p.examPart }));
}

export const metadata: Metadata = { title: "Luyện thi theo kỹ năng" };

type WritingTask = Extract<Question, { type: "letter" | "essay" | "short_writing" }>;
const isWriting = (q: Question): q is WritingTask => q.type === "letter" || q.type === "essay" || q.type === "short_writing";
const isSentence = (q: Question): q is SentenceTask => q.type === "sentence_with_word";

/** F13 — Luyện một phần thi: chiến thuật + bài luyện (Học / Thi) hoặc phòng viết. */
export default function PracticePartPage(props: PageProps<"/[course]/practice/[part]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <PracticePartPageContent {...props} />
    </Suspense>
  );
}

async function PracticePartPageContent({ params }: PageProps<"/[course]/practice/[part]">) {
  const { course, part } = await params;
  if (!isCourseSlug(course)) notFound();
  const examPart = decodeURIComponent(part);
  const parts = await getPracticeParts(course);
  const info = parts.find((p) => p.examPart === examPart);
  if (!info) notFound();
  const bank = await getBank(course, examPart);

  // Thời gian chế độ Thi: theo phần (nếu đề quy định) hoặc chia theo số câu của kỹ năng
  const sectionQuestions = parts
    .filter((p) => p.examId === info.examId && p.sectionId === info.sectionId)
    .reduce((n, p) => n + p.part.questions, 0);
  const minutes = info.part.minutes ?? Math.max(3, Math.round((info.sectionMinutes * info.part.questions) / sectionQuestions));
  const writingTasks = bank.filter(isWriting);
  const speakingTasks = bank.filter(isSpeakingTask);
  const sentenceTasks = bank.filter(isSentence);
  // Nghe/Đọc: chia ngân hàng thành các bộ đúng cỡ phần thi
  const sets: Question[][] = [];
  for (let i = 0; writingTasks.length === 0 && speakingTasks.length === 0 && sentenceTasks.length === 0 && bank.length > 0; i++) {
    const set = pickSet(bank, info.part.questions, i);
    if (i > 0 && set[0] === sets[0][0]) break; // đã vòng lại bộ đầu
    sets.push(set);
  }

  return (
    <CourseStudyProvider course={course}>
      <Link href={`/${course}/practice`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-accent">
        <ChevronLeft size={16} /> Luyện thi theo dạng
      </Link>
      <div className="mb-5 rounded-2xl bg-linear-to-r from-accent to-accent-2 p-5 text-white shadow">
        <p className="text-sm text-white/85">
          {info.examName} · {info.sectionName}
        </p>
        <h1 className="text-2xl font-bold">{info.part.name}</h1>
        <p className="mt-1 text-white/90">
          {info.part.desc} ·{" "}
          {writingTasks.length || speakingTasks.length || sentenceTasks.length ? `${writingTasks.length + speakingTasks.length + sentenceTasks.length} đề` : `${info.count} câu${sets.length > 1 ? ` (${sets.length} bộ)` : ""} · chế độ Thi ${minutes} phút/bộ`}
        </p>
      </div>
      <div className="flex flex-col gap-6">
        {info.guide && <PartGuideView guide={info.guide} />}
        <section>
          <h2 className="mb-3 text-xl font-bold">Luyện tập</h2>
          {bank.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-accent/40 bg-card p-6 text-center text-muted">
              Phần này đang được soạn câu luyện.
            </p>
          ) : sentenceTasks.length ? (
            <SentencePractice tasks={sentenceTasks} examPart={examPart} />
          ) : speakingTasks.length ? (
            <SpeakingPractice tasks={speakingTasks} partLabel={`${info.examName} · ${info.part.name}`} />
          ) : writingTasks.length ? (
            <WritingPractice tasks={writingTasks} guide={info.guide} examPart={examPart} />
          ) : (
            <PracticeSets sets={sets} minutes={minutes} />
          )}
        </section>
      </div>
    </CourseStudyProvider>
  );
}
