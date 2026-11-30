import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getCourseExams } from "@/lib/content";
import { ExamOverview } from "@/components/exam-overview";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Thi thử" };

export default async function MockPage({ params }: PageProps<"/[course]/mock">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const exams = await getCourseExams(course);

  return (
    <>
      <PageHeader
        title="Thi thử mô phỏng"
        subtitle={
          <>
            Cấu trúc đề đọc từ file cấu hình — đổi format chỉ cần sửa file. Phòng thi mô phỏng: <Badge tone="muted">GĐ 5 · F16</Badge>
          </>
        }
      />
      <div className="flex flex-col gap-4">
        {exams.map((exam) => (
          <ExamOverview key={exam.id} exam={exam} />
        ))}
      </div>
    </>
  );
}
