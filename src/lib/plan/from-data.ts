import { getSettings } from "@/lib/store/actions";
import { todayKey } from "@/lib/store/store";
import type { CourseData } from "@/lib/store/types";
import { buildPlan, type Plan, type PlanLesson } from "./schedule";

export type PlanLessonMeta = { id: string; title: string; kind: "foundation" | "unit" | "strategy"; hasContent: boolean };

const STEPS = ["theory", "exercises", "apply", "summary"] as const;

/** Lập kế hoạch từ dữ liệu học hiện tại. Trả về null nếu chưa đặt ngày thi. */
export function planFromData(data: CourseData, lessons: PlanLessonMeta[], mockIds: string[], now = new Date()): { plan: Plan; today: string } | null {
  const s = getSettings(data);
  if (!s.examDate) return null;
  const today = todayKey(now);
  const items: PlanLesson[] = lessons.map((l) => {
    const p = data.lessons[l.id];
    const steps = p?.steps ?? {};
    return { ...l, steps, done: STEPS.every((k) => steps[k]) };
  });
  return {
    today,
    plan: buildPlan({ today, examDate: s.examDate, minutesPerDay: s.minutesPerDay, restDays: s.restDays, lessons: items, hasMock: mockIds.length > 0, mockIds }),
  };
}
