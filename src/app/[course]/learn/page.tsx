import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCourseSlug } from "@/lib/courses";
import { getCourse } from "@/lib/content";
import { Badge, PageHeader } from "@/components/ui";
import type { LessonRef } from "@/schemas/course";

export const metadata: Metadata = { title: "Học" };

const KIND_LABEL: Record<LessonRef["kind"], string> = {
  foundation: "Nền tảng",
  unit: "Bài học",
  strategy: "Chiến thuật",
};

export default async function LearnPage({ params }: PageProps<"/[course]/learn">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const info = await getCourse(course);
  const sorted = info.lessons.toSorted((a, b) => a.order - b.order);
  const units = sorted.filter((l) => l.kind === "unit");
  const lessons = sorted.map((l) => ({ ...l, unitNo: units.indexOf(l) + 1 }));

  return (
    <>
      <PageHeader
        title="Lộ trình học"
        subtitle="Mỗi bài: lý thuyết → kiểm tra nhanh → bài tập có giải thích → áp dụng thực tế → tổng kết. Đạt ≥70% để mở bài tiếp theo."
      />
      <ol className="flex flex-col gap-3">
        {lessons.map((l) => {
          return (
            <li key={l.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {l.kind === "unit" ? `Bài ${l.unitNo}` : KIND_LABEL[l.kind]}
                </span>
                <Badge tone="muted">{l.status === "ready" ? "Sẵn sàng" : l.status === "draft" ? "Bản nháp" : "Sắp có"}</Badge>
              </div>
              <h2 className="mt-1 font-semibold">
                {l.title}
                {l.titleNative && (
                  <span lang={info.language} className={`ml-2 font-normal text-muted ${info.language === "zh" ? "zh" : ""}`}>
                    {l.titleNative}
                  </span>
                )}
              </h2>
              {l.grammarFocus.length > 0 && (
                <p className="mt-2 text-sm">
                  <span className="text-muted">Ngữ pháp: </span>
                  <span lang={info.language === "zh" ? "zh" : undefined}>{l.grammarFocus.join(" · ")}</span>
                </p>
              )}
              {l.writing && (
                <p className="mt-1 text-sm">
                  <span className="text-muted">Viết: </span>
                  {l.writing}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
