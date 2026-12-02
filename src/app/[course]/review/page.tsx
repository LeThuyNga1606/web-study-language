import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getCourseBank } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { ReviewSession } from "@/components/review-session";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Ôn tập" };

/** F11 — Ôn tập ngắt quãng (FSRS). */
export default function ReviewPage(props: PageProps<"/[course]/review">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <ReviewPageContent {...props} />
    </Suspense>
  );
}

async function ReviewPageContent({ params }: PageProps<"/[course]/review">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const bank = await getCourseBank(course);
  return (
    <CourseStudyProvider course={course}>
      <PageHeader title="Ôn tập hôm nay" subtitle="Lặp lại ngắt quãng: thẻ hiện lại đúng lúc bạn sắp quên. Đánh giá thật lòng để lịch ôn chính xác." />
      <ReviewSession vocab={bank.vocab} questions={bank.questions} parentOf={bank.parentOf} />
    </CourseStudyProvider>
  );
}
