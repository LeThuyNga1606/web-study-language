import { Suspense } from "react";
import CourseLoading from "@/components/course-loading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { COURSES, isCourseSlug } from "@/lib/courses";
import { getAvailableLessons, getCourse, getLesson, getTheoryIndex } from "@/lib/content";
import { LessonProvider } from "@/components/lesson-context";
import { prerequisites } from "@/lib/lesson-lock";
import { LessonGate, LessonStepper } from "@/components/lesson-progress";
import { IpaToggle, PinyinToggle } from "@/components/pinyin-toggle";

export async function generateStaticParams({ params }: { params: { course: string } }) {
  if (!isCourseSlug(params.course)) return [];
  return (await getAvailableLessons(params.course)).map((lesson) => ({ lesson }));
}

export default function LessonLayout(props: LayoutProps<"/[course]/learn/[lesson]">) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <LessonLayoutContent {...props} />
    </Suspense>
  );
}

async function LessonLayoutContent({ children, params }: LayoutProps<"/[course]/learn/[lesson]">) {
  const { course, lesson: lessonId } = await params;
  if (!isCourseSlug(course)) notFound();
  const [info, bundle, theory, available] = await Promise.all([
    getCourse(course),
    getLesson(course, lessonId),
    getTheoryIndex(course),
    getAvailableLessons(course),
  ]);
  if (!bundle) notFound();

  const { ref, lesson } = bundle;
  const ordered = info.lessons.toSorted((a, b) => a.order - b.order).filter((l) => available.includes(l.id));
  const previous = prerequisites(ordered, ref.id).map((l) => ({ id: l.id, title: l.title }));
  const lang = info.language;

  return (
    <LessonProvider
      course={course}
      courseId={COURSES[course].id}
      lessonId={ref.id}
      lang={lang}
      vocab={lesson.vocab}
      theory={theory}
    >
      <div className="mb-5 flex flex-col gap-3">
        <Link href={`/${course}/learn`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-accent print:hidden">
          <ChevronLeft size={16} /> Lộ trình học
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-2 rounded-2xl bg-linear-to-r from-accent to-accent-2 p-5 text-white shadow">
          <div>
            <h1 className="text-2xl font-bold">{ref.title}</h1>
            {ref.titleNative && (
              <p lang={lang} className={`text-white/90 ${lang === "zh" ? "zh" : ""}`}>
                {ref.titleNative}
              </p>
            )}
          </div>
          {lang === "zh" ? <PinyinToggle onDark /> : <IpaToggle onDark />}
        </div>
        <LessonStepper course={course} courseId={COURSES[course].id} lessonId={ref.id} />
      </div>
      <LessonGate course={course} courseId={COURSES[course].id} previous={previous}>
        {children}
      </LessonGate>
    </LessonProvider>
  );
}
