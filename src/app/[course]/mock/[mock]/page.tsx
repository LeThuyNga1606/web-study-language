import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getMock, getMockDefs, getPlacement } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { ExamRunner } from "@/components/exam/exam-runner";

export async function generateStaticParams({ params }: { params: { course: string } }) {
  if (!isCourseSlug(params.course)) return [];
  const defs = await getMockDefs(params.course);
  return [...defs.map((d) => ({ mock: d.id })), { mock: "placement" }];
}

export const metadata: Metadata = { title: "Thi thử & Kiểm tra đầu vào" };

/** F16 Thi thử mô phỏng · F15 Đề tổng hợp · F03 Kiểm tra đầu vào (mã đề "placement"). */
export default function MockPage(props: PageProps<"/[course]/mock/[mock]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <MockPageContent {...props} />
    </Suspense>
  );
}

async function MockPageContent({ params }: PageProps<"/[course]/mock/[mock]">) {
  const { course, mock } = await params;
  if (!isCourseSlug(course)) notFound();
  const isPlacement = mock === "placement";
  const defs = await getMockDefs(course);
  if (!isPlacement && !defs.some((d) => d.id === mock)) notFound();

  const bundle = isPlacement ? await getPlacement(course) : await getMock(course, mock);
  const [info, available] = await Promise.all([getCourse(course), getAvailableLessons(course)]);
  const lessons = info.lessons
    .toSorted((a, b) => a.order - b.order)
    .filter((l) => available.includes(l.id))
    .map((l) => ({ id: l.id, title: l.title }));

  return (
    <CourseStudyProvider course={course}>
      <Link href={`/${course}/mock`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-accent">
        <ChevronLeft size={16} /> Thi thử
      </Link>
      <div className="mb-5 rounded-2xl bg-linear-to-r from-accent to-accent-2 p-5 text-white shadow">
        <h1 className="text-2xl font-bold">{bundle?.def.name ?? (isPlacement ? "Kiểm tra đầu vào" : "Thi thử")}</h1>
        <p className="mt-1 text-white/90">{isPlacement ? "Khoảng 20–30 phút · biết trình độ hiện tại và nên học từ đâu." : "Mô phỏng phòng thi trên máy: đồng hồ, khóa phần, báo cáo quy đổi điểm."}</p>
      </div>
      {bundle ? (
        <ExamRunner bundle={bundle} kind={isPlacement ? "placement" : "mock"} lessons={lessons} />
      ) : (
        <p className="rounded-2xl border border-dashed border-accent/40 bg-card p-8 text-center text-muted">Đề này đang được soạn — chưa có đủ nội dung để thi thử.</p>
      )}
    </CourseStudyProvider>
  );
}
