"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Tiến độ học — GĐ 1 lưu TẠM trong trình duyệt (localStorage), tách theo khóa.
 * GĐ 2 sẽ chuyển sang Supabase (bảng LessonProgress, Attempt, Mistake — plan.md mục 9)
 * và đồng bộ giữa máy tính ↔ điện thoại.
 */

export type StepKey = "theory" | "exercises" | "apply" | "summary";

export type MistakeRecord = {
  questionId: string;
  tags: string[];
  count: number;
  lastAt: string;
};

export type LessonProgress = {
  steps: Partial<Record<StepKey, boolean>>;
  bestScore?: number; // % bài tập
  lastScore?: number;
  attempts?: number;
  mistakes: Record<string, MistakeRecord>;
  drafts?: Record<string, string>; // bài viết áp dụng thực tế đang làm dở
  checklist?: Record<string, number[]>; // các mục checklist đã tick
  updatedAt?: string;
};

export type CourseProgress = { lessons: Record<string, LessonProgress> };

const EVENT = "wsl-progress";
const key = (courseId: string) => `wsl:v1:${courseId}`;

function read(courseId: string): CourseProgress {
  try {
    const raw = localStorage.getItem(key(courseId));
    if (raw) return JSON.parse(raw) as CourseProgress;
  } catch {
    /* bỏ qua dữ liệu hỏng */
  }
  return { lessons: {} };
}

function write(courseId: string, data: CourseProgress) {
  try {
    localStorage.setItem(key(courseId), JSON.stringify(data));
  } catch {
    /* hết dung lượng / chế độ ẩn danh — bỏ qua */
  }
  window.dispatchEvent(new Event(EVENT));
}

const emptyLesson = (): LessonProgress => ({ steps: {}, mistakes: {} });

export function updateLesson(courseId: string, lessonId: string, fn: (p: LessonProgress) => LessonProgress) {
  const data = read(courseId);
  const next = fn(data.lessons[lessonId] ?? emptyLesson());
  data.lessons[lessonId] = { ...next, updatedAt: new Date().toISOString() };
  write(courseId, data);
}

export function markStep(courseId: string, lessonId: string, step: StepKey) {
  updateLesson(courseId, lessonId, (p) => ({ ...p, steps: { ...p.steps, [step]: true } }));
}

/** Ghi kết quả một lần làm bài tập + cập nhật sổ lỗi sai của bài. */
export function recordExerciseResult(
  courseId: string,
  lessonId: string,
  scorePercent: number,
  wrong: { questionId: string; tags: string[] }[],
  passed: boolean,
) {
  updateLesson(courseId, lessonId, (p) => {
    const mistakes = { ...p.mistakes };
    const now = new Date().toISOString();
    for (const w of wrong) {
      const prev = mistakes[w.questionId];
      mistakes[w.questionId] = { questionId: w.questionId, tags: w.tags, count: (prev?.count ?? 0) + 1, lastAt: now };
    }
    // Làm đúng lại thì vẫn giữ trong sổ (để ôn), không xóa — GĐ 2 sẽ tính "đã khắc phục".
    return {
      ...p,
      lastScore: scorePercent,
      bestScore: Math.max(p.bestScore ?? 0, scorePercent),
      attempts: (p.attempts ?? 0) + 1,
      mistakes,
      steps: { ...p.steps, exercises: (p.steps.exercises ?? false) || passed },
    };
  });
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Đọc tiến độ của cả khóa (cập nhật tự động khi có thay đổi). `null` khi đang render trên server. */
export function useCourseProgress(courseId: string): CourseProgress | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key(courseId)) ?? "";
      } catch {
        return "";
      }
    },
    () => null,
  );
  return useMemo(() => {
    if (raw === null) return null;
    try {
      return raw ? (JSON.parse(raw) as CourseProgress) : { lessons: {} };
    } catch {
      return { lessons: {} };
    }
  }, [raw]);
}

export function useLessonProgress(courseId: string, lessonId: string): LessonProgress | null {
  const course = useCourseProgress(courseId);
  return course ? (course.lessons[lessonId] ?? emptyLesson()) : null;
}

/** Bài đã hoàn thành theo điều kiện mở khóa (plan.md mục 5): xong bước 1–6 và bài tập ≥70%. */
export function isLessonDone(p: LessonProgress | undefined): boolean {
  return !!p && !!p.steps.theory && !!p.steps.exercises && !!p.steps.apply && !!p.steps.summary;
}
