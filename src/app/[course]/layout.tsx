import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { COURSE_SLUGS, COURSES, isCourseSlug } from "@/lib/courses";
import { getCourse } from "@/lib/content";
import { CourseBottomNav, CourseSidebar } from "@/components/course-nav";
import { BackToTop } from "@/components/back-to-top";
import { StudyTimer } from "@/components/app-runtime";
import CourseLoading from "@/components/course-loading";

export function generateStaticParams() {
  return COURSE_SLUGS.map((course) => ({ course }));
}

export default function CourseLayout(props: LayoutProps<"/[course]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <CourseWorkspace {...props} />
    </Suspense>
  );
}

async function CourseWorkspace({ children, params }: LayoutProps<"/[course]">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const info = await getCourse(course);

  return (
    <div data-course={course} className="course-workspace flex min-h-dvh">
      <CourseSidebar course={course} courseName={info.shortName} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh tiêu đề trên điện thoại */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card/90 px-4 py-3 backdrop-blur md:hidden print:hidden">
          <span className="font-semibold text-accent">{info.shortName}</span>
          <Link href="/" className="text-sm text-muted">
            Đổi khóa
          </Link>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 pb-24 md:px-8 md:pt-10 md:pb-12">{children}</main>
      </div>
      <CourseBottomNav course={course} />
      <BackToTop />
      <StudyTimer courseId={COURSES[course].id} />
    </div>
  );
}
