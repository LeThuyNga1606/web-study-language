import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getMockDefs } from "@/lib/content";
import { PlanView } from "@/components/plan-view";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Kế hoạch học" };

/** F17 — Kế hoạch học theo ngày thi. */
export default function PlanPage(props: PageProps<"/[course]/plan">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <PlanPageContent {...props} />
    </Suspense>
  );
}

async function PlanPageContent({ params }: PageProps<"/[course]/plan">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, available, mocks] = await Promise.all([getCourse(course), getAvailableLessons(course), getMockDefs(course)]);
  const lessons = info.lessons
    .toSorted((a, b) => a.order - b.order)
    .map((l) => ({ id: l.id, title: l.title, kind: l.kind, hasContent: available.includes(l.id) }));

  return (
    <>
      <PageHeader title="Kế hoạch học" subtitle="Lịch từng ngày từ nay đến ngày thi. Tự tính lại theo tiến độ thật của bạn." />
      <PlanView course={course} courseId={COURSES[course].id} lessons={lessons} mockIds={mocks.map((m) => m.id)} />
    </>
  );
}
