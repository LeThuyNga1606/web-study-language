import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getLesson } from "@/lib/content";
import { ExerciseRunner } from "@/components/questions/exercise-runner";

export async function generateMetadata({ params }: PageProps<"/[course]/learn/[lesson]/exercises">): Promise<Metadata> {
  const { course, lesson } = await params;
  if (!isCourseSlug(course)) return {};
  const b = await getLesson(course, lesson);
  return { title: b ? `${b.ref.title} — Bài tập` : "Bài tập" };
}

/** Bước 2: Bài tập có chấm & giải thích (F06, F07, F08). */
export default async function ExercisesPage({ params }: PageProps<"/[course]/learn/[lesson]/exercises">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const bundle = await getLesson(course, lessonId);
  if (!bundle) notFound();

  // Câu kiểm tra nhanh của phần lý thuyết dùng làm ngân hàng "câu tương tự".
  const practicePool = bundle.theory.flatMap((t) => t.quiz);

  return <ExerciseRunner exercises={bundle.exercises} practicePool={practicePool} />;
}
