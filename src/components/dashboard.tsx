"use client";

import Link from "next/link";
import { theoryHref } from "@/lib/theory-href";
import { BookOpen, CalendarDays, CircleAlert, Flame, Layers, PlayCircle, Timer } from "lucide-react";
import type { TheoryIndexEntry } from "@/lib/content/load";
import { mastery } from "@/lib/bank";
import { buildQueue } from "@/lib/srs";
import { getSettings, isLessonDone, newCardsLeftToday, streakDays } from "@/lib/store/actions";
import { todayKey, useCourseData } from "@/lib/store/store";
import { planFromData, type PlanLessonMeta } from "@/lib/plan/from-data";
import { LESSON_STEPS } from "./lesson-progress";

const SKILLS: { key: string; label: string }[] = [
  { key: "listening", label: "Nghe" },
  { key: "reading", label: "Đọc" },
  { key: "writing", label: "Viết" },
  { key: "speaking", label: "Nói" },
  { key: "grammar", label: "Ngữ pháp" },
  { key: "vocabulary", label: "Từ vựng" },
];

export function daysUntil(dateStr: string, now = new Date()): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function Dashboard({
  course,
  courseId,
  lessons,
  theory,
  planLessons,
  mockId,
}: {
  course: string;
  courseId: string;
  lessons: { id: string; title: string }[];
  theory: Record<string, TheoryIndexEntry>;
  planLessons: PlanLessonMeta[];
  mockId?: string;
}) {
  const data = useCourseData(courseId);
  if (!data) return <div className="h-96 animate-pulse rounded-2xl bg-card" />;

  const settings = getSettings(data);
  const now = new Date();
  const today = data.studyLog[todayKey(now)];
  const minutesToday = Math.round((today?.seconds ?? 0) / 60);
  const streak = streakDays(data, now);
  const days = settings.examDate ? daysUntil(settings.examDate, now) : null;

  const planRes = planFromData(data, planLessons, mockId, now);
  const planToday = planRes?.plan.days.find((d) => d.date === planRes.today);

  const cards = Object.values(data.cards);
  const queue = buildQueue(cards, newCardsLeftToday(data), now);
  const openMistakes = Object.values(data.mistakes).filter((m) => !m.resolved).length;

  const done = lessons.filter((l) => isLessonDone(data.lessons[l.id]));
  const next = lessons.find((l) => !isLessonDone(data.lessons[l.id]));
  const nextStep = next ? LESSON_STEPS.find((s) => !data.lessons[next.id]?.steps[s.key]) : undefined;
  const nextHref = next ? `/${course}/learn/${next.id}${nextStep?.segment ? `/${nextStep.segment}` : ""}` : `/${course}/learn`;

  const weak = Object.entries(data.theoryStats)
    .map(([id, st]) => ({ id, m: mastery(st), n: st.correct + st.wrong }))
    .filter((x) => x.m !== null && x.m < 60 && x.n >= 3 && theory[x.id])
    .sort((a, b) => (a.m ?? 0) - (b.m ?? 0))
    .slice(0, 3);

  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const k = todayKey(d);
    return { k, label: d.toLocaleDateString("vi-VN", { weekday: "short" }), min: Math.round((data.studyLog[k]?.seconds ?? 0) / 60) };
  });
  const maxMin = Math.max(settings.minutesPerDay, ...last7.map((x) => x.min));

  return (
    <div className="flex flex-col gap-4">
      {/* Dải thông tin chính */}
      <div className="grid grid-cols-3 gap-2">
        <Tile
          icon={<CalendarDays size={18} />}
          value={days === null ? "—" : days >= 0 ? `${days}` : "Đã thi"}
          label={days === null ? "Chưa đặt ngày thi" : "ngày đến kỳ thi"}
          href={days === null ? `/${course}/settings` : undefined}
        />
        <Tile icon={<Flame size={18} />} value={`${streak}`} label="ngày học liên tiếp" />
        <Tile icon={<Timer size={18} />} value={`${minutesToday}/${settings.minutesPerDay}`} label="phút hôm nay" />
      </div>

      {/* Kế hoạch hôm nay (F17) */}
      {planToday && (
        <section className="rounded-2xl border-2 border-accent/40 bg-card p-5 shadow-sm" data-testid="plan-today">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Kế hoạch hôm nay</h2>
            <Link href={`/${course}/plan`} className="text-sm font-medium text-accent hover:underline">
              Xem cả kế hoạch →
            </Link>
          </div>
          {!planRes!.plan.onTrack && <p className="mt-2 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">{planRes!.plan.message}</p>}
          <ul className="mt-3 flex flex-col gap-1.5">
            {planToday.tasks.map((t, i) => (
              <li key={i}>
                {t.href && t.ready ? (
                  <Link href={`/${course}/${t.href}`} className="flex items-center gap-2 rounded-xl bg-accent-soft/60 px-3 py-2 text-sm hover:ring-2 hover:ring-accent">
                    <span className="flex-1">{t.label}</span>
                    {t.minutes > 0 && <span className="text-xs text-muted">{t.minutes}′</span>}
                  </Link>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-accent-soft/60 px-3 py-2 text-sm">
                    <span className="flex-1">{t.label}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Việc hôm nay */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-bold">Việc hôm nay</h2>
        <ul className="mt-3 flex flex-col gap-2">
          <Todo
            href={`/${course}/review`}
            icon={<Layers size={20} />}
            title={queue.queue.length ? `Ôn ${queue.due.length} thẻ đến hạn + ${queue.fresh.length} thẻ mới` : "Không có thẻ cần ôn"}
            done={queue.queue.length === 0 && cards.length > 0}
          />
          <Todo
            href={nextHref}
            icon={<PlayCircle size={20} />}
            title={next ? `${nextStep ? `${nextStep.label}: ` : ""}${next.title}` : "Đã học xong các bài hiện có"}
            done={!next}
          />
          <Todo
            href={`/${course}/mistakes`}
            icon={<CircleAlert size={20} />}
            title={openMistakes ? `Luyện lại ${openMistakes} lỗi chưa khắc phục` : "Không còn lỗi sai cần luyện"}
            done={openMistakes === 0}
          />
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Tiến độ & kỹ năng */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Tiến độ</h2>
          <p className="mt-1 text-sm text-muted">
            Hoàn thành {done.length}/{lessons.length} bài đã có nội dung
          </p>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-accent-soft">
            <div className="h-full rounded-full bg-linear-to-r from-accent to-accent-2" style={{ width: `${lessons.length ? (done.length / lessons.length) * 100 : 0}%` }} />
          </div>
          <h3 className="mt-4 font-semibold">Độ chính xác theo kỹ năng</h3>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {SKILLS.map((s) => {
              const st = data.skillStats[s.key];
              const m = mastery(st);
              return (
                <li key={s.key}>
                  <div className="flex justify-between">
                    <span>{s.label}</span>
                    <span className="text-muted">{m === null ? (s.key === "listening" || s.key === "speaking" ? "GĐ 3–4" : "chưa có") : `${m}% · ${st!.correct + st!.wrong} câu`}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-accent-soft">
                    <div className={`h-full rounded-full ${m === null ? "" : m < 60 ? "bg-danger" : m < 80 ? "bg-warn" : "bg-success"}`} style={{ width: `${m ?? 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">7 ngày gần nhất</h2>
          <div className="mt-3 flex h-32 items-end gap-2">
            {last7.map((d) => (
              <div key={d.k} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-muted">{d.min || ""}</span>
                <div
                  className={`w-full rounded-t-md ${d.min >= settings.minutesPerDay ? "bg-success" : "bg-accent"}`}
                  style={{ height: `${Math.max(d.min ? 6 : 2, (d.min / maxMin) * 96)}px`, opacity: d.min ? 1 : 0.25 }}
                />
                <span className="text-[11px] text-muted">{d.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Số phút học mỗi ngày (xanh lá = đạt mục tiêu {settings.minutesPerDay} phút).</p>

          <h3 className="mt-4 font-semibold">Điểm yếu cần ôn</h3>
          {weak.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Chưa có điểm yếu rõ rệt (cần ≥3 câu và dưới 60%).</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-1.5">
              {weak.map((w) => (
                <li key={w.id}>
                  <Link
                    href={theoryHref(course, theory[w.id])}
                    className="inline-flex items-center gap-1 text-sm font-medium text-danger hover:underline"
                  >
                    <BookOpen size={14} /> {theory[w.id].title} · {w.m}%
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/${course}/grammar`} className="mt-2 inline-block text-sm font-medium text-accent hover:underline">
            Mở Sổ tay ngữ pháp →
          </Link>
        </section>
      </div>
    </div>
  );
}

function Tile({ icon, value, label, href }: { icon: React.ReactNode; value: string; label: string; href?: string }) {
  const body = (
    <>
      <span className="text-accent">{icon}</span>
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </>
  );
  const cls = "flex flex-col items-center gap-0.5 rounded-2xl border border-border bg-card px-2 py-3 text-center shadow-sm";
  return href ? (
    <Link href={href} className={`${cls} hover:border-accent`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Todo({ href, icon, title, done }: { href: string; icon: React.ReactNode; title: string; done: boolean }) {
  return (
    <li>
      <Link
        href={href}
        className={`flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition ${done ? "bg-success-soft text-success" : "bg-accent-soft text-foreground hover:ring-2 hover:ring-accent"}`}
      >
        <span className={done ? "text-success" : "text-accent"}>{icon}</span>
        <span className="flex-1">{title}</span>
        {done ? "✓" : "→"}
      </Link>
    </li>
  );
}

/** Thẻ khóa học ở trang chủ: tiến độ, ngày thi, thẻ cần ôn. */
export function HomeCourseStats({ courseId, lessonIds }: { courseId: string; lessonIds: string[] }) {
  const data = useCourseData(courseId);
  if (!data) return <div className="mt-4 h-14 animate-pulse rounded-lg bg-accent-soft" />;
  const s = getSettings(data);
  const days = s.examDate ? daysUntil(s.examDate) : null;
  const done = lessonIds.filter((id) => isLessonDone(data.lessons[id])).length;
  const q = buildQueue(Object.values(data.cards), newCardsLeftToday(data));
  return (
    <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
      <div className="rounded-lg bg-accent-soft p-2">
        <dt className="text-xs text-muted">Bài xong</dt>
        <dd className="font-semibold">
          {done}/{lessonIds.length}
        </dd>
      </div>
      <div className="rounded-lg bg-accent-soft p-2">
        <dt className="text-xs text-muted">Thẻ cần ôn</dt>
        <dd className="font-semibold">{q.queue.length}</dd>
      </div>
      <div className="rounded-lg bg-accent-soft p-2">
        <dt className="text-xs text-muted">Đến ngày thi</dt>
        <dd className="font-semibold">{days === null ? "—" : `${days} ngày`}</dd>
      </div>
    </dl>
  );
}
