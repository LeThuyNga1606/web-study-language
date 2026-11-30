import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COURSE_SLUGS } from "@/lib/courses";
import { getCourse } from "@/lib/content";

export default async function Home() {
  const courses = await Promise.all(COURSE_SLUGS.map((slug) => getCourse(slug)));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-10">
      <h1 className="text-2xl font-bold">Học & Luyện thi</h1>
      <p className="mt-1 text-muted">Chọn khóa học. Hai khóa tách biệt hoàn toàn về nội dung, tiến độ và đề thi.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {courses.map((c) => {
          const units = c.lessons.filter((l) => l.kind !== "strategy").length;
          const strategies = c.lessons.length - units;
          return (
            <Link
              key={c.slug}
              href={`/${c.slug}`}
              data-course={c.slug}
              className="group flex flex-col rounded-2xl border border-border bg-card p-5 transition hover:border-accent hover:shadow-sm"
            >
              <span className="h-1.5 w-12 rounded-full bg-accent" />
              <h2 className="mt-4 text-lg font-semibold">{c.name}</h2>
              <p className="mt-1 text-sm text-muted">{c.target}</p>
              <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg bg-accent-soft p-2">
                  <dt className="text-muted">Bài học</dt>
                  <dd className="font-semibold">{units}</dd>
                </div>
                <div className="rounded-lg bg-accent-soft p-2">
                  <dt className="text-muted">Chiến thuật</dt>
                  <dd className="font-semibold">{strategies}</dd>
                </div>
              </dl>
              {/* Tiến độ / ngày thi / thẻ cần ôn: có ở GĐ 2 khi kết nối database */}
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-accent">
                Vào học <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
