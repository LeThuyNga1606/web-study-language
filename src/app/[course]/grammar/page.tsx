import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getCourseBank } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { GrammarHandbook } from "@/components/grammar-handbook";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Sổ tay ngữ pháp" };

/** F21 — Sổ tay ngữ pháp: tra cứu theo nhóm + mức thành thạo + luyện riêng từng điểm. */
export default function GrammarPage(props: PageProps<"/[course]/grammar">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <GrammarPageContent {...props} />
    </Suspense>
  );
}

async function GrammarPageContent({ params }: PageProps<"/[course]/grammar">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const bank = await getCourseBank(course);
  return (
    <CourseStudyProvider course={course}>
      <PageHeader
        title="Sổ tay ngữ pháp"
        subtitle="Mọi điểm lý thuyết của khóa, xếp theo nhóm. Mức thành thạo tính từ các câu bạn đã làm (dưới 60% là yếu)."
      />
      <GrammarHandbook theory={bank.theory} questions={bank.questions} parentOf={bank.parentOf} />
    </CourseStudyProvider>
  );
}
