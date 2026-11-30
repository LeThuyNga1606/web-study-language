import Link from "next/link";
import { notFound } from "next/navigation";
import { COURSE_SLUGS, COURSES, isCourseSlug } from "@/lib/courses";
import { getCourse } from "@/lib/content";
import { CourseBottomNav, CourseSidebar } from "@/components/course-nav";
import { StudyTimer } from "@/components/app-runtime";

export function generateStaticParams() {
  return COURSE_SLUGS.map((course) => ({ course }));
}

export default async function CourseLayout({ children, params }: LayoutProps<"/[course]">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const info = await getCourse(course);

  return (
    <div data-course={course} className="flex min-h-dvh">
      <CourseSidebar course={course} courseName={info.shortName} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh tiêu đề trên điện thoại */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden print:hidden">
          <span className="font-semibold text-accent">{info.shortName}</span>
          <Link href="/" className="text-sm text-muted">
            Đổi khóa
          </Link>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-10">{children}</main>
      </div>
      <CourseBottomNav course={course} />
      <StudyTimer courseId={COURSES[course].id} />
    </div>
  );
}
