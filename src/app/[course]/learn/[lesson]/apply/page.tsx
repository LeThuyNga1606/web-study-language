import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getLesson } from "@/lib/content";
import { ApplyTaskCard } from "@/components/apply-task";
import { CompleteStepButton } from "@/components/lesson-progress";

export const metadata: Metadata = { title: "Áp dụng" };

/** Bước 3: Áp dụng thực tế (F09). */
export default function ApplyPage(props: PageProps<"/[course]/learn/[lesson]/apply">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <ApplyPageContent {...props} />
    </Suspense>
  );
}

async function ApplyPageContent({ params }: PageProps<"/[course]/learn/[lesson]/apply">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const bundle = await getLesson(course, lessonId);
  if (!bundle) notFound();
  const tasks = bundle.lesson.apply;

  return (
    <div className="flex flex-col gap-5">
      {tasks.length === 0 && <p className="text-muted">Bài này chưa có nhiệm vụ áp dụng.</p>}
      {tasks.map((t, i) => (
        <ApplyTaskCard key={t.id} task={t} index={i + 1} />
      ))}
      <div className="flex justify-center py-4">
        <CompleteStepButton
          courseId={COURSES[course].id}
          lessonId={lessonId}
          step="apply"
          href={`/${course}/learn/${lessonId}/summary`}
        >
          Đã làm xong → Tổng kết bài
        </CompleteStepButton>
      </div>
    </div>
  );
}
