"use client";

import Link from "next/link";
import { CalendarDays, CheckCircle2, Clock, TriangleAlert } from "lucide-react";
import { planFromData, type PlanLessonMeta } from "@/lib/plan/from-data";
import type { PlanDay } from "@/lib/plan/schedule";
import { useCourseData } from "@/lib/store/store";

const PHASE: Record<PlanDay["phase"], { label: string; cls: string }> = {
  learn: { label: "Học bài", cls: "bg-accent-soft text-accent" },
  practice: { label: "Luyện thi", cls: "bg-warn-soft text-warn" },
  final: { label: "Nước rút", cls: "bg-danger/10 text-danger" },
  rest: { label: "Nghỉ", cls: "bg-background text-muted border border-border" },
  exam: { label: "Ngày thi", cls: "bg-success-soft text-success" },
};

const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });

function taskHref(course: string, href: string) {
  return href ? `/${course}/${href}` : undefined;
}

export function PlanView({ course, courseId, lessons, mockIds }: { course: string; courseId: string; lessons: PlanLessonMeta[]; mockIds: string[] }) {
  const data = useCourseData(courseId);
  if (!data) return <div className="h-96 animate-pulse rounded-2xl bg-card" />;
  const res = planFromData(data, lessons, mockIds);
  if (!res)
    return (
      <div className="rounded-2xl border-2 border-dashed border-accent/40 bg-accent-soft/40 p-6 text-center">
        <CalendarDays className="mx-auto text-accent" />
        <p className="mt-2 font-medium">Chưa đặt ngày thi nên chưa lập được kế hoạch.</p>
        <Link href={`/${course}/settings`} className="mt-3 inline-block rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
          Đặt ngày thi trong Cài đặt
        </Link>
      </div>
    );
  const { plan, today } = res;
  const todayPlan = plan.days.find((d) => d.date === today);
  // Chỉ liệt kê chi tiết 14 ngày tới; phần còn lại gom theo tuần cho gọn
  const upcoming = plan.days.filter((d) => d.date > today).slice(0, 13);
  const rest = plan.days.filter((d) => d.date > today).slice(13);
  const weeks: { from: string; to: string; phase: string; minutes: number }[] = [];
  for (let i = 0; i < rest.length; i += 7) {
    const w = rest.slice(i, i + 7);
    const counts = new Map<string, number>();
    for (const d of w) counts.set(d.phase, (counts.get(d.phase) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0] as PlanDay["phase"];
    weeks.push({ from: w[0].date, to: w.at(-1)!.date, phase: PHASE[top].label, minutes: w.reduce((n, d) => n + d.minutes, 0) });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={`flex items-start gap-3 rounded-2xl border p-4 ${plan.onTrack ? "border-success/40 bg-success-soft" : "border-warn/50 bg-warn-soft"}`} data-testid="plan-message">
        {plan.onTrack ? <CheckCircle2 className="shrink-0 text-success" /> : <TriangleAlert className="shrink-0 text-warn" />}
        <div className="text-sm">
          <p className="font-semibold">
            Còn {plan.daysLeft} ngày đến kỳ thi · {plan.lessonsLeft} bài chưa xong
          </p>
          <p className="mt-0.5">{plan.message}</p>
          <p className="mt-1 text-muted">
            Chia: {plan.phases.learnDays} ngày học bài → {plan.phases.practiceDays} ngày luyện thi → {plan.phases.finalDays} ngày nước rút.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border-2 border-accent/40 bg-card p-5 shadow-sm">
        <h2 className="text-lg font-bold">Hôm nay · {fmt(today)}</h2>
        {todayPlan ? <TaskList day={todayPlan} course={course} /> : <p className="mt-2 text-sm text-muted">Hôm nay không có việc trong kế hoạch.</p>}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">14 ngày tới</h2>
        {upcoming.map((d) => (
          <div key={d.date} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{fmt(d.date)}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PHASE[d.phase].cls}`}>{PHASE[d.phase].label}</span>
              {d.minutes > 0 && (
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted">
                  <Clock size={12} /> {d.minutes} phút
                </span>
              )}
            </div>
            {d.phase !== "rest" && <TaskList day={d} course={course} />}
          </div>
        ))}
      </section>

      {weeks.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold">Các tuần sau</h2>
          <ul className="mt-2 divide-y divide-border text-sm">
            {weeks.map((w) => (
              <li key={w.from} className="flex items-center justify-between gap-2 py-1.5">
                <span>
                  {fmt(w.from)} → {fmt(w.to)}
                </span>
                <span className="text-muted">
                  {w.phase} · ~{Math.round(w.minutes / 60)} giờ
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Kế hoạch được tính lại mỗi lần bạn mở trang, dựa trên tiến độ thật.</p>
        </section>
      )}
    </div>
  );
}

function TaskList({ day, course }: { day: PlanDay; course: string }) {
  return (
    <ul className="mt-2 flex flex-col gap-1.5">
      {day.tasks.map((t, i) => {
        const href = taskHref(course, t.href);
        const body = (
          <>
            <span className="flex-1">{t.label}</span>
            {!t.ready && <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted">Sắp có</span>}
            {t.minutes > 0 && <span className="text-xs text-muted">{t.minutes}′</span>}
          </>
        );
        const cls = "flex items-center gap-2 rounded-xl bg-accent-soft/60 px-3 py-2 text-sm";
        return (
          <li key={i}>
            {href && t.ready ? (
              <Link href={href} className={`${cls} hover:ring-2 hover:ring-accent`}>
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
