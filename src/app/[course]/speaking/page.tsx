import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mic, Repeat2 } from "lucide-react";
import { isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getCourseBank, getPracticeParts } from "@/lib/content";
import { CourseStudyProvider } from "@/components/course-study-provider";
import { Shadowing } from "@/components/speaking/shadowing";
import { PinyinToggle } from "@/components/pinyin-toggle";
import { Badge, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Luyện nói" };

/** F14 — Luyện nói: luyện theo đề thi (giám khảo AI) + shadowing. */
export default function SpeakingPage(props: PageProps<"/[course]/speaking">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <SpeakingPageContent {...props} />
    </Suspense>
  );
}

async function SpeakingPageContent({ params }: PageProps<"/[course]/speaking">) {
  const { course } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bank, parts, available] = await Promise.all([getCourse(course), getCourseBank(course), getPracticeParts(course), getAvailableLessons(course)]);
  const speakingParts = parts.filter((p) => p.sectionId === "speaking" || p.examId.startsWith("speaking"));
  const lessons = info.lessons.filter((l) => available.includes(l.id) && bank.sentences.some((s) => s.lessonId === l.id)).map((l) => ({ id: l.id, title: l.title }));

  return (
    <CourseStudyProvider course={course}>
      <PageHeader
        title="Luyện nói"
        subtitle="Nói theo đúng format phòng thi với giám khảo (giọng máy) và AI chấm; hoặc luyện phát âm bằng cách nói theo câu mẫu."
      />

      <section className="mb-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Mic size={18} className="text-accent" /> Luyện theo đề thi
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {speakingParts.map((p) => (
            <li key={p.examPart}>
              {p.count > 0 ? (
                <Link
                  href={`/${course}/practice/${p.examPart}`}
                  className="block h-full rounded-2xl border-2 border-accent/30 bg-card p-4 shadow-sm transition hover:border-accent hover:shadow"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{p.part.name}</span>
                    <Badge>{p.count} đề</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">{p.part.desc}</p>
                </Link>
              ) : (
                <div className="h-full rounded-2xl border border-border bg-card/70 p-4 opacity-80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{p.part.name}</span>
                    <Badge tone="muted">Sắp có</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">{p.part.desc}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Repeat2 size={18} className="text-accent" /> Shadowing — nói theo câu mẫu
          </h2>
          {info.language === "zh" && <PinyinToggle />}
        </div>
        <Shadowing sentences={bank.sentences} lessons={lessons} />
      </section>
    </CourseStudyProvider>
  );
}
