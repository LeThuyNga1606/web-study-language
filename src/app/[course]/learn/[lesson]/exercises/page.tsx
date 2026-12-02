import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getLesson } from "@/lib/content";
import { ExerciseRunner } from "@/components/questions/exercise-runner";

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

  return <ExerciseRunner exercises={bundle.exercises} practicePool={practicePool} />;
}
