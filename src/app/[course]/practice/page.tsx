import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenCheck, Headphones, Mic, PenLine } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getPracticeParts } from "@/lib/content";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện thi" };

const ICON: Record<string, ReactNode> = {
  listening: <Headphones size={18} />,
  reading: <BookOpenCheck size={18} />,
  writing: <PenLine size={18} />,
  speaking: <Mic size={18} />,
};

/** F13 — Luyện thi theo từng phần của đề. */
export default function PracticePage(props: PageProps<"/[course]/practice">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <PracticePageContent {...props} />
    </Suspense>
  );
}

async function PracticePageContent({ params }: PageProps<"/[course]/practice">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const parts = await getPracticeParts(course);

  // Nhóm theo đề → kỹ năng
  const groups = new Map<string, typeof parts>();
  for (const p of parts) {
    const key = `${p.examName} — ${p.sectionName}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  return (
    <>
      <PageHeader
        title="Luyện thi theo dạng"
        subtitle="Luyện riêng từng phần của đề. Mỗi phần có chiến thuật làm bài, chế độ Học (xem giải thích ngay) và chế độ Thi (tính giờ như thật)."
      />
      <div className="flex flex-col gap-6">
        {[...groups.entries()].map(([title, items]) => (
          <section key={title}>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <span className="text-accent">{ICON[items[0].sectionId] ?? null}</span>
              {title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {items.map((p) => {
                const ready = p.count > 0;
                const inner = (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{p.part.name}</span>
                      {ready ? <Badge>{p.count} {p.sectionId === "speaking" || p.sectionId === "writing" ? "đề" : "câu"}</Badge> : <Badge tone="muted">Sắp có</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted">{p.part.desc}</p>
                    {p.guide && <p className="mt-2 text-sm">{p.guide.summary}</p>}
                  </>
                );
                return (
                  <li key={p.examPart}>
                    {ready ? (
                      <Link
                        href={`/${course}/practice/${p.examPart}`}
                        className="block h-full rounded-2xl border-2 border-accent/30 bg-card p-4 shadow-sm transition hover:border-accent hover:shadow"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <div className="h-full rounded-2xl border border-border bg-card/70 p-4 opacity-80">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
