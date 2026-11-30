import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getTheoryIndex } from "@/lib/content";
import { Dashboard } from "@/components/dashboard";
import { PageHeader } from "@/components/ui";

/** F02 — Tổng quan khóa học. */
export default async function CourseDashboard({ params }: PageProps<"/[course]">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, available, theory] = await Promise.all([getCourse(course), getAvailableLessons(course), getTheoryIndex(course)]);
  const lessons = info.lessons
    .toSorted((a, b) => a.order - b.order)
    .filter((l) => available.includes(l.id))
    .map((l) => ({ id: l.id, title: l.title }));

  return (
    <>
      <PageHeader title={info.name} subtitle={info.target} />
      <Dashboard course={course} courseId={COURSES[course].id} lessons={lessons} theory={theory} />
    </>
  );
}
