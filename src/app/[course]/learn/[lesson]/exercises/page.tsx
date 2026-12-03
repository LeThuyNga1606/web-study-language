import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getLesson } from "@/lib/content";
import { ExerciseRunner } from "@/components/questions/exercise-runner";
import { SentencePractice, type SentenceTask } from "@/components/sentence-practice";
import { WritingPractice } from "@/components/writing-room";
import type { Question } from "@/schemas/question";

export const metadata: Metadata = { title: "Bài tập" };

/** Bước 2: Bài tập có chấm & giải thích (F06, F07, F08). */
export default function ExercisesPage(props: PageProps<"/[course]/learn/[lesson]/exercises">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <ExercisesPageContent {...props} />
    </Suspense>
  );
}

async function ExercisesPageContent({ params }: PageProps<"/[course]/learn/[lesson]/exercises">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const bundle = await getLesson(course, lessonId);
  if (!bundle) notFound();

  // Câu kiểm tra nhanh của phần lý thuyết dùng làm ngân hàng "câu tương tự".
  const practicePool = bundle.theory.flatMap((t) => t.quiz);

  // Câu đặt câu (HSK) không chấm tự động → luyện riêng bên dưới, chấm bằng AI
  const sentences = bundle.exercises.filter((q): q is SentenceTask => q.type === "sentence_with_word");

  const writings = bundle.exercises.filter((q): q is Extract<Question, { type: "short_writing" }> => q.type === "short_writing");

  return (
    <>
      <ExerciseRunner exercises={bundle.exercises} practicePool={practicePool} />
      {sentences.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-1 text-xl font-bold">Đặt câu với từ cho sẵn</h2>
          <p className="mb-3 text-sm text-muted">Không tính vào điểm bài tập. Viết một câu cho mỗi từ rồi xem câu mẫu hoặc chấm bằng AI.</p>
          <SentencePractice tasks={sentences} examPart={`lesson.${lessonId}`} />
        </section>
      )}
      {writings.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-1 text-xl font-bold">Viết đoạn ngắn</h2>
          <p className="mb-3 text-sm text-muted">Không tính vào điểm bài tập.</p>
          <WritingPractice tasks={writings} examPart={`lesson.${lessonId}`} />
        </section>
      )}
    </>
  );
}
