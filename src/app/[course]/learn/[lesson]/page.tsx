import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Flag, MessageCircleQuestion } from "lucide-react";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getCourse, getLesson } from "@/lib/content";
import { TheoryArticle, VocabList } from "@/components/theory-view";
import { CompleteStepButton } from "@/components/lesson-progress";
import { RichText } from "@/components/rich-text";
import { TheoryControls } from "@/components/theory-controls";
import { LessonMindmap } from "@/components/mindmap";

export const metadata: Metadata = { title: "Lý thuyết" };

/** Bước 1: Lý thuyết + kiểm tra nhanh (F04, F05). */
export default function TheoryPage(props: PageProps<"/[course]/learn/[lesson]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <TheoryPageContent {...props} />
    </Suspense>
  );
}

async function TheoryPageContent({ params }: PageProps<"/[course]/learn/[lesson]">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bundle] = await Promise.all([getCourse(course), getLesson(course, lessonId)]);
  if (!bundle) notFound();
  const { lesson, theory } = bundle;
  const lang = info.language;
  const hasVocabPoint = theory.some((t) => t.kind === "vocabulary");

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold">
          <Flag size={18} className="text-accent" /> Mục tiêu bài học
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {lesson.objectives.map((o, i) => (
            <li key={i}>
              <RichText text={o} />
            </li>
          ))}
        </ul>
        {lesson.warmUp && (
          <p className="mt-3 flex gap-2 rounded-xl bg-accent-soft/60 p-3 text-sm">
            <MessageCircleQuestion size={18} className="shrink-0 text-accent" />
            <span>
              <strong>Khởi động: </strong>
              <RichText text={lesson.warmUp} />
            </span>
          </p>
        )}
      </section>

      {/* Mục lục nhanh */}
      <nav aria-label="Mục lục" className="flex flex-wrap gap-2 print:hidden">
        {theory.map((t, i) => (
          <a key={t.id} href={`#${t.anchor}`} className="rounded-full bg-card px-3 py-1 text-sm font-medium ring-1 ring-border hover:bg-accent-soft hover:text-accent">
            {i + 1}. {t.title}
          </a>
        ))}
        {lesson.mindmap && (
          <a href="#so-do-tu-duy" className="rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
            🧠 Sơ đồ tư duy
          </a>
        )}
      </nav>

      {!hasVocabPoint && lesson.vocab.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-xl font-bold">Từ vựng</h2>
          <VocabList vocab={lesson.vocab} lang={lang} />
        </section>
      )}

      <TheoryControls />

      {theory.map((t, i) => (
        <TheoryArticle key={t.id} t={t} lang={lang} vocab={lesson.vocab} index={i + 1} />
      ))}

      {lesson.mindmap && <LessonMindmap map={lesson.mindmap} vocab={lesson.vocab} lang={lang} />}

      <div className="flex justify-center py-4">
        <CompleteStepButton
          courseId={COURSES[course].id}
          lessonId={lessonId}
          step="theory"
          href={`/${course}/learn/${lessonId}/exercises`}
          addVocab={lesson.vocab.map((v) => v.id)}
        >
          Đã học xong lý thuyết → Làm bài tập
        </CompleteStepButton>
      </div>
    </div>
  );
}
