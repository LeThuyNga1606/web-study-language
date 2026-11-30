"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { addVocabCards, isLessonDone, markStep, useLessonProgress } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";
import type { StepKey } from "@/lib/store/types";
import { PASS_PERCENT } from "@/lib/grading/objective";

export const LESSON_STEPS: { key: StepKey; segment: string; label: string; hint: string }[] = [
  { key: "theory", segment: "", label: "Lý thuyết", hint: "Từ vựng, ngữ pháp, kiểm tra nhanh" },
  { key: "exercises", segment: "exercises", label: "Bài tập", hint: `Chấm & giải thích, cần ≥${PASS_PERCENT}%` },
  { key: "apply", segment: "apply", label: "Áp dụng", hint: "Nhiệm vụ thực tế" },
  { key: "summary", segment: "summary", label: "Tổng kết", hint: "Ôn nhanh cả bài" },
];

/** Thanh 4 bước của bài học, có dấu tích bước đã xong. */
export function LessonStepper({ course, courseId, lessonId }: { course: string; courseId: string; lessonId: string }) {
  const pathname = usePathname();
  const progress = useLessonProgress(courseId, lessonId);
  const base = `/${course}/learn/${lessonId}`;
  return (
    <nav aria-label="Các bước của bài" className="grid grid-cols-4 gap-1.5 print:hidden">
      {LESSON_STEPS.map((s, i) => {
        const href = s.segment ? `${base}/${s.segment}` : base;
        const active = pathname === href;
        const done = !!progress?.steps[s.key];
        return (
          <Link
            key={s.key}
            href={href}
            aria-current={active ? "step" : undefined}
            className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-xs font-medium transition sm:text-sm ${
              active ? "bg-accent text-accent-foreground shadow" : "bg-card text-foreground hover:bg-accent-soft"
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                done ? "bg-success text-white" : active ? "bg-white/25" : "bg-accent-soft text-accent"
              }`}
            >
              {done ? <Check size={14} /> : i + 1}
            </span>
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Điều kiện mở khóa (plan.md mục 5, đã chốt giữ): bài chỉ mở khi các bài có nội dung đứng trước đã hoàn thành
 * (xong 4 bước, bài tập ≥70%).
 */
export function useLessonLock(courseId: string, previousLessonIds: string[]) {
  const course = useCourseData(courseId);
  if (!course) return { ready: false, blockedBy: null as string | null };
  const blockedBy = previousLessonIds.find((id) => !isLessonDone(course.lessons[id])) ?? null;
  return { ready: true, blockedBy };
}

export function LessonGate({
  course,
  courseId,
  previous,
  children,
}: {
  course: string;
  courseId: string;
  previous: { id: string; title: string }[];
  children: ReactNode;
}) {
  const { ready, blockedBy } = useLessonLock(
    courseId,
    previous.map((p) => p.id),
  );
  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-card" />;
  if (blockedBy) {
    const p = previous.find((x) => x.id === blockedBy)!;
    return (
      <div className="rounded-2xl border-2 border-dashed border-accent/40 bg-card p-6 text-center">
        <Lock className="mx-auto text-accent" />
        <p className="mt-2 font-semibold">Bài này chưa mở</p>
        <p className="mt-1 text-sm text-muted">
          Hoàn thành bài <strong>{p.title}</strong> (đủ 4 bước, bài tập ≥{PASS_PERCENT}%) để mở khóa.
        </p>
        <Link
          href={`/${course}/learn/${p.id}`}
          className="mt-4 inline-block rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground"
        >
          Học bài {p.title}
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

/** Nút "xong bước này → sang bước sau". */
export function CompleteStepButton({
  courseId,
  lessonId,
  step,
  href,
  children,
  addVocab,
}: {
  courseId: string;
  lessonId: string;
  step: StepKey;
  href: string;
  children: ReactNode;
  /** Học xong lý thuyết → tự thêm từ vựng của bài vào flashcard (F11). */
  addVocab?: string[];
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        markStep(courseId, lessonId, step);
        if (addVocab?.length) addVocabCards(courseId, addVocab.map((vocabId) => ({ vocabId, lessonId })));
        router.push(href);
      }}
      className="rounded-xl bg-linear-to-r from-accent to-accent-2 px-6 py-3 font-semibold text-white shadow transition hover:brightness-110 print:hidden"
    >
      {children}
    </button>
  );
}
