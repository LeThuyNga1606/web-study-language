"use client";

import { CheckCircle2, Lock, PlayCircle } from "lucide-react";
import { isLessonDone } from "@/lib/store/actions";
import { useCourseData } from "@/lib/store/store";

/** Trạng thái một bài trong lộ trình: Hoàn thành / Đang học (điểm) / Bắt đầu / Đang khóa. */
export function LessonStatus({ courseId, lessonId, previousIds }: { courseId: string; lessonId: string; previousIds: string[] }) {
  const course = useCourseData(courseId);
  if (!course) return <span className="inline-block h-6 w-20 animate-pulse rounded-full bg-accent-soft" />;
  const p = course.lessons[lessonId];
  const locked = previousIds.some((id) => !isLessonDone(course.lessons[id]));

  if (isLessonDone(p))
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
        <CheckCircle2 size={14} /> Hoàn thành · {p!.bestScore}%
      </span>
    );
  if (locked)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-muted ring-1 ring-border">
        <Lock size={14} /> Đang khóa
      </span>
    );
  const steps = p ? Object.values(p.steps).filter(Boolean).length : 0;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground">
      <PlayCircle size={14} /> {steps === 0 ? "Bắt đầu học" : `Đang học · ${steps}/4 bước`}
    </span>
  );
}
