import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardCheck, GraduationCap, Timer } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getCourseExams, getMockDefs } from "@/lib/content";
import { ExamOverview } from "@/components/exam-overview";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Thi thử" };

export default function MockPage(props: PageProps<"/[course]/mock">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <MockPageContent {...props} />
    </Suspense>
  );
}

async function MockPageContent({ params }: PageProps<"/[course]/mock">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [exams, defs] = await Promise.all([getCourseExams(course), getMockDefs(course)]);

  return (
    <>
      <PageHeader
        title="Thi thử mô phỏng"
        subtitle="Làm trọn bộ đề với đồng hồ, khóa từng phần và báo cáo quy đổi điểm — để quen cách thi và áp lực thời gian."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {defs.map((d) => (
          <Link key={d.id} href={`/${course}/mock/${d.id}`} className="group rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm transition hover:border-accent hover:shadow">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
              <Timer size={14} /> Thi thử · Đề tổng hợp
            </span>
            <h2 className="mt-2 text-lg font-bold">{d.name}</h2>
            <p className="mt-1 text-sm text-muted">{d.description}</p>
            <p className="mt-3 text-sm font-semibold text-accent">Vào làm bài →</p>
          </Link>
        ))}
        {defs.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-card/70 p-5">
            <Badge tone="muted">Sắp có</Badge>
            <p className="mt-2 text-sm text-muted">Đề thi thử của khóa này đang được soạn (HSK: theo lịch nội dung từ tháng 2/2027).</p>
          </div>
        )}
        <Link href={`/${course}/mock/placement`} className="rounded-2xl border-2 border-border bg-card p-5 shadow-sm transition hover:border-accent hover:shadow">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent">
            <GraduationCap size={14} /> Kiểm tra đầu vào
          </span>
          <h2 className="mt-2 text-lg font-bold">Biết trình độ hiện tại</h2>
          <p className="mt-1 text-sm text-muted">Bài test ngắn: ngữ pháp & từ vựng, đọc, nghe. Gợi ý bài nào đã vững có thể bỏ qua, nên bắt đầu từ đâu.</p>
          <p className="mt-3 text-sm font-semibold text-accent">Làm kiểm tra →</p>
        </Link>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <ClipboardCheck size={18} className="text-accent" /> Cấu trúc đề thi thật
        </h2>
        <div className="flex flex-col gap-4">
          {exams.map((exam) => (
            <ExamOverview key={exam.id} exam={exam} />
          ))}
        </div>
      </section>
    </>
  );
}
