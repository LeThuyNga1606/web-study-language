import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getCourseBank } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { VocabBook } from "@/components/vocab-book";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Từ vựng" };

/** F18 — Sổ từ vựng của khóa. */
export default function VocabPage(props: PageProps<"/[course]/vocab">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <VocabPageContent {...props} />
    </Suspense>
  );
}

async function VocabPageContent({ params }: PageProps<"/[course]/vocab">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bank, available] = await Promise.all([getCourse(course), getCourseBank(course), getAvailableLessons(course)]);
  const lessons = info.lessons.filter((l) => available.includes(l.id)).map((l) => ({ id: l.id, title: l.title }));
  return (
    <CourseStudyProvider course={course}>
      <PageHeader
        title="Từ vựng"
        subtitle={`${bank.vocab.length} từ trong các bài đã có. Từ của một bài được tự thêm vào flashcard khi bạn học xong phần lý thuyết bài đó.`}
      />
      <VocabBook vocab={bank.vocab} lessons={lessons} />
    </CourseStudyProvider>
  );
}
