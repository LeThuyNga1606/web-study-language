import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getBank, getPracticeParts } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { ExerciseRunner } from "@/components/questions/exercise-runner";
import { PartGuideView } from "@/components/part-guide";
import { WritingPractice } from "@/components/writing-room";
import { SpeakingPractice } from "@/components/speaking/speaking-session";
import type { Question } from "@/schemas/question";

export async function generateStaticParams({ params }: { params: { course: string } }) {
  if (!isCourseSlug(params.course)) return [];
  return (await getPracticeParts(params.course)).map((p) => ({ part: p.examPart }));
}

export async function generateMetadata({ params }: PageProps<"/[course]/practice/[part]">): Promise<Metadata> {
  const { course, part } = await params;
  if (!isCourseSlug(course)) return {};
  const p = (await getPracticeParts(course)).find((x) => x.examPart === decodeURIComponent(part));
  return { title: p ? `Luyện ${p.sectionName} — ${p.part.name}` : "Luyện thi" };
}

type WritingTask = Extract<Question, { type: "letter" | "essay" | "short_writing" }>;
const isWriting = (q: Question): q is WritingTask => q.type === "letter" || q.type === "essay" || q.type === "short_writing";
type SpeakingTask = Extract<Question, { type: "open_speaking" }>;
const isSpeaking = (q: Question): q is SpeakingTask => q.type === "open_speaking";

/** F13 — Luyện một phần thi: chiến thuật + bài luyện (Học / Thi) hoặc phòng viết. */
export default async function PracticePartPage({ params }: PageProps<"/[course]/practice/[part]">) {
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
  const speakingTasks = bank.filter(isSpeaking);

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
          {writingTasks.length || speakingTasks.length ? `${writingTasks.length + speakingTasks.length} đề` : `${info.count} câu · chế độ Thi ${minutes} phút`}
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
          ) : speakingTasks.length ? (
            <SpeakingPractice tasks={speakingTasks} partLabel={`${info.examName} · ${info.part.name}`} />
          ) : writingTasks.length ? (
            <WritingPractice tasks={writingTasks} guide={info.guide} examPart={examPart} />
          ) : (
            <ExerciseRunner exercises={bank} practicePool={[]} context="practice" timeLimitMinutes={minutes} />
          )}
        </section>
      </div>
    </CourseStudyProvider>
  );
}
