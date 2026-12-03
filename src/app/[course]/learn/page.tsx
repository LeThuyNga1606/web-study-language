import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse } from "@/lib/content";
import { prerequisites } from "@/lib/lesson-lock";
import { Badge, PageHeader } from "@/components/ui";
import { LessonStatus } from "@/components/lesson-status";
import type { LessonRef } from "@/schemas/course";

export const metadata: Metadata = { title: "Học" };

const KIND_LABEL: Record<LessonRef["kind"], string> = {
  foundation: "Nền tảng",
  unit: "Bài học",
  strategy: "Chiến thuật",
};

export default function LearnPage(props: PageProps<"/[course]/learn">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <LearnPageContent {...props} />
    </Suspense>
  );
}

async function LearnPageContent({ params }: PageProps<"/[course]/learn">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, available] = await Promise.all([getCourse(course), getAvailableLessons(course)]);
  const sorted = info.lessons.toSorted((a, b) => a.order - b.order);
  const units = sorted.filter((l) => l.kind === "unit");
  const availableOrdered = sorted.filter((l) => available.includes(l.id));
  const lessons = sorted.map((l) => ({
    ...l,
    unitNo: units.indexOf(l) + 1,
    hasContent: available.includes(l.id),
    previousIds: prerequisites(availableOrdered, l.id).map((p) => p.id),
  }));

  return (
    <>
      <PageHeader
        title="Lộ trình học"
        subtitle="Mỗi bài 4 bước: Lý thuyết (+ kiểm tra nhanh) → Bài tập có giải thích → Áp dụng thực tế → Tổng kết. Đạt ≥70% bài tập để mở bài tiếp theo."
      />
      <Link
        href={`/${course}/mock/placement`}
        className="mb-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-accent/40 bg-accent-soft/40 px-4 py-3 text-sm transition hover:border-accent"
      >
        <span>
          <strong>Chưa biết bắt đầu từ đâu?</strong> Làm bài kiểm tra đầu vào (~35 phút) để biết bài nào đã vững, có thể bỏ qua.
        </span>
        <span className="shrink-0 font-semibold text-accent">Làm kiểm tra →</span>
      </Link>
      <ol className="flex flex-col gap-3">
        {lessons.map((l) => {
          const inner = (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {l.kind === "unit" ? `Bài ${l.unitNo}` : KIND_LABEL[l.kind]}
                </span>
                {l.hasContent ? (
                  <LessonStatus courseId={COURSES[course].id} lessonId={l.id} previousIds={l.previousIds} />
                ) : (
                  <Badge tone="muted">Sắp có</Badge>
                )}
                {l.status === "draft" && <Badge tone="warn">Bản nháp · chờ bạn duyệt</Badge>}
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
            </>
          );
          return (
            <li key={l.id}>
              {l.hasContent ? (
                <Link
                  href={`/${course}/learn/${l.id}`}
                  className="block rounded-2xl border-2 border-accent/30 bg-card p-4 shadow-sm transition hover:border-accent hover:shadow"
                >
                  {inner}
                </Link>
              ) : (
                <div className="rounded-2xl border border-border bg-card/70 p-4 opacity-80">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
