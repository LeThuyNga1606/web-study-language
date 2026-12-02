import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getCourseBank } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { MistakeBook } from "@/components/mistake-book";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

/** F12 — Sổ lỗi sai của cả khóa. */
export default function MistakesPage(props: PageProps<"/[course]/mistakes">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <MistakesPageContent {...props} />
    </Suspense>
  );
}

async function MistakesPageContent({ params }: PageProps<"/[course]/mistakes">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bank, available] = await Promise.all([getCourse(course), getCourseBank(course), getAvailableLessons(course)]);
  const lessons = info.lessons.filter((l) => available.includes(l.id)).map((l) => ({ id: l.id, title: l.title }));
  return (
    <CourseStudyProvider course={course}>
      <PageHeader title="Sổ lỗi sai" subtitle="Mọi câu bạn từng làm sai trong khóa. Làm đúng 2 lần liên tiếp thì lỗi được đánh dấu đã khắc phục." />
      <MistakeBook questions={bank.questions} parentOf={bank.parentOf} lessons={lessons} />
    </CourseStudyProvider>
  );
}
