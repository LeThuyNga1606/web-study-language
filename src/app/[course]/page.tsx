import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getMockDefs, getTheoryIndex } from "@/lib/content";
import { Dashboard } from "@/components/dashboard";
import { PageHeader } from "@/components/ui";

/** F02 — Tổng quan khóa học. */
export default function CourseDashboard(props: PageProps<"/[course]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <CourseDashboardContent {...props} />
    </Suspense>
  );
}

async function CourseDashboardContent({ params }: PageProps<"/[course]">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, available, theory, mocks] = await Promise.all([getCourse(course), getAvailableLessons(course), getTheoryIndex(course), getMockDefs(course)]);
  const planLessons = info.lessons
    .toSorted((a, b) => a.order - b.order)
    .map((l) => ({ id: l.id, title: l.title, kind: l.kind, hasContent: available.includes(l.id) }));
  const lessons = info.lessons
    .toSorted((a, b) => a.order - b.order)
    .filter((l) => available.includes(l.id))
    .map((l) => ({ id: l.id, title: l.title }));

  return (
    <>
      <PageHeader title={info.name} subtitle={info.target} />
      <Dashboard course={course} courseId={COURSES[course].id} lessons={lessons} theory={theory} planLessons={planLessons} mockIds={mocks.map((m) => m.id)} />
    </>
  );
}
