import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COURSE_SLUGS, COURSES } from "@/lib/courses";
import { getAvailableLessons, getCourse } from "@/lib/content";
import { HomeCourseStats } from "@/components/dashboard";

export default async function Home() {
  const courses = await Promise.all(
    COURSE_SLUGS.map(async (slug) => ({ info: await getCourse(slug), available: await getAvailableLessons(slug) })),
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-10">
      <h1 className="bg-linear-to-r from-blue-600 to-rose-600 bg-clip-text text-3xl font-bold text-transparent">Học & Luyện thi</h1>
      <p className="mt-1 text-muted">Chọn khóa học. Hai khóa tách biệt hoàn toàn về nội dung, tiến độ và đề thi.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {courses.map(({ info: c, available }) => (
          <Link
            key={c.slug}
            href={`/${c.slug}`}
            data-course={c.slug}
            className="group flex flex-col rounded-2xl border-2 border-transparent bg-card p-5 shadow-sm transition hover:border-accent hover:shadow-md"
          >
            <span className="h-2 w-16 rounded-full bg-linear-to-r from-accent to-accent-2" />
            <h2 className="mt-4 text-lg font-semibold">{c.name}</h2>
            <p className="mt-1 text-sm text-muted">{c.target}</p>
            <HomeCourseStats courseId={COURSES[c.slug].id} lessonIds={available} />
            <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-accent">
              Vào học <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
