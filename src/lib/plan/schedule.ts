/**
 * Kế hoạch học theo ngày thi (plan.md F17) — hàm thuần, kiểm thử được.
 *
 * Tính lại MỖI LẦN từ tiến độ hiện tại → tự điều chỉnh: học chậm thì kế hoạch dồn việc còn lại vào số ngày còn lại
 * (và cảnh báo cần bao nhiêu phút/ngày), học nhanh thì dư thời gian cho luyện thi.
 *
 * Các giai đoạn tính từ hôm nay đến ngày thi:
 *  1. Học bài   — các bài còn lại, mỗi ngày: ôn flashcard + một phần bài học.
 *  2. Luyện thi — xoay vòng Nghe / Đọc / Viết / Nói / Sổ lỗi sai; thi thử định kỳ.
 *  3. Nước rút  — 3 ngày cuối: ôn nhẹ, không học mới.
 *  4. Ngày thi.
 */

export type StepKey = "theory" | "exercises" | "apply" | "summary";

export type PlanLesson = {
  id: string;
  title: string;
  kind: "foundation" | "unit" | "strategy";
  hasContent: boolean;
  done: boolean;
  steps: Partial<Record<StepKey, boolean>>;
};

export type PlanInput = {
  /** Hôm nay, dạng "YYYY-MM-DD" (giờ máy) */
  today: string;
  /** Ngày thi "YYYY-MM-DD" */
  examDate: string;
  minutesPerDay: number;
  /** Ngày nghỉ trong tuần: 0 = Chủ nhật … 6 = Thứ bảy */
  restDays?: number[];
  lessons: PlanLesson[];
  /** Có đề thi thử không (để xếp lịch thi thử) */
  hasMock: boolean;
  /** Các đề thi thử, dùng luân phiên cho lịch thi thử (mặc định mock-01) */
  mockIds?: string[];
  /** Có phần Nói / Viết luyện được không */
  skills?: { writing: boolean; speaking: boolean };
};

export type TaskKind = "review" | "lesson" | "practice" | "mock" | "mistakes" | "light" | "exam";

export type PlanTask = {
  kind: TaskKind;
  label: string;
  minutes: number;
  lessonId?: string;
  step?: StepKey | "strategy";
  /** Đường dẫn con trong khóa, vd. "learn/u03-work/exercises", "mock/mock-01", "practice" */
  href: string;
  ready: boolean; // nội dung đã có chưa
};

export type PlanDay = {
  date: string;
  phase: "learn" | "practice" | "final" | "rest" | "exam";
  tasks: PlanTask[];
  minutes: number;
};

export type Plan = {
  days: PlanDay[];
  daysLeft: number;
  lessonsLeft: number;
  /** Phút/ngày tối thiểu để kịp học hết bài trước giai đoạn luyện thi */
  requiredMinutes: number;
  onTrack: boolean;
  message: string;
  phases: { learnDays: number; practiceDays: number; finalDays: number };
};

export const STEP_MINUTES: Record<StepKey, number> = { theory: 30, exercises: 25, apply: 25, summary: 10 };
export const STEP_LABEL: Record<StepKey | "strategy", string> = {
  theory: "Lý thuyết",
  exercises: "Bài tập",
  apply: "Áp dụng thực tế",
  summary: "Tổng kết",
  strategy: "Chiến thuật",
};
const STEP_SEGMENT: Record<StepKey, string> = { theory: "", exercises: "/exercises", apply: "/apply", summary: "/summary" };
const STEP_ORDER: StepKey[] = ["theory", "exercises", "apply", "summary"];
const STRATEGY_MINUTES = 40;

const toUtc = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => fromUtc(toUtc(s) + n * 86_400_000);
export const diffDays = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
const weekday = (s: string) => new Date(toUtc(s)).getUTCDay();

type Chunk = { lesson: PlanLesson; step: StepKey | "strategy"; minutes: number };

/** Các việc học còn lại (theo thứ tự), mỗi bước một khối. */
function remainingChunks(lessons: PlanLesson[]): Chunk[] {
  const out: Chunk[] = [];
  for (const l of lessons) {
    if (l.done) continue;
    if (l.kind === "strategy") {
      if (!l.steps.theory) out.push({ lesson: l, step: "strategy", minutes: STRATEGY_MINUTES });
      continue;
    }
    for (const s of STEP_ORDER) if (!l.steps[s]) out.push({ lesson: l, step: s, minutes: STEP_MINUTES[s] });
  }
  return out;
}

const hrefFor = (c: Chunk) => `learn/${c.lesson.id}${c.step === "strategy" ? "" : STEP_SEGMENT[c.step]}`;

export function buildPlan(input: PlanInput): Plan {
  const { today, examDate } = input;
  const rest = new Set(input.restDays ?? []);
  const total = diffDays(today, examDate); // số ngày từ hôm nay đến ngày thi (ngày thi không tính là ngày học)
  const budget = Math.max(15, input.minutesPerDay);
  const review = Math.min(20, Math.max(5, Math.round(budget * 0.25)));
  const lessonBudget = Math.max(10, budget - review);
  const chunks = remainingChunks(input.lessons);
  const lessonsLeft = input.lessons.filter((l) => !l.done).length;

  if (total < 1) {
    return { days: [], daysLeft: Math.max(0, total), lessonsLeft, requiredMinutes: 0, onTrack: true, message: total === 0 ? "Hôm nay là ngày thi — chúc bạn làm bài tốt!" : "Ngày thi đã qua. Hãy đặt ngày thi mới trong Cài đặt.", phases: { learnDays: 0, practiceDays: 0, finalDays: 0 } };
  }

  // Các ngày học (không tính ngày nghỉ), từ hôm nay đến hôm trước ngày thi
  const dates = Array.from({ length: total }, (_, i) => addDays(today, i));
  const studyDates = dates.filter((d) => !rest.has(weekday(d)));

  const finalN = Math.min(3, Math.max(0, studyDates.length - 1));
  const beforeFinal = studyDates.slice(0, studyDates.length - finalN);
  const finalDates = studyDates.slice(studyDates.length - finalN);

  // Giai đoạn luyện thi chiếm ~35% (7–45 ngày); phần còn lại để học bài
  const reserve = Math.min(45, Math.max(7, Math.round(beforeFinal.length * 0.35)));
  const idealLearnDays = Math.max(0, beforeFinal.length - reserve);

  const lessonMinutes = chunks.reduce((n, c) => n + c.minutes, 0);
  const daysNeeded = Math.ceil(lessonMinutes / lessonBudget);
  // Nếu không kịp: kéo dài giai đoạn học vào quỹ luyện thi nhưng giữ tối thiểu 7 ngày luyện thi
  const learnDayCount = Math.min(beforeFinal.length - Math.min(7, beforeFinal.length), Math.max(idealLearnDays, daysNeeded));
  const learnDates = beforeFinal.slice(0, Math.max(0, Math.min(learnDayCount, beforeFinal.length)));
  const practiceDates = beforeFinal.slice(learnDates.length);

  // Phút/ngày cần để kịp học hết trong giai đoạn học "lý tưởng"
  const availableLearn = Math.max(1, Math.min(idealLearnDays, learnDates.length) || learnDates.length || 1);
  const requiredMinutes = lessonMinutes === 0 ? 0 : Math.ceil(lessonMinutes / availableLearn) + review;
  const onTrack = daysNeeded <= Math.max(idealLearnDays, 1) || lessonMinutes === 0;

  const days = new Map<string, PlanDay>();
  const put = (date: string, phase: PlanDay["phase"], tasks: PlanTask[]) => {
    days.set(date, { date, phase, tasks, minutes: tasks.reduce((n, t) => n + t.minutes, 0) });
  };
  for (const d of dates) if (rest.has(weekday(d))) put(d, "rest", [{ kind: "light", label: "Ngày nghỉ", minutes: 0, href: "", ready: true }]);

  const reviewTask = (m = review): PlanTask => ({ kind: "review", label: "Ôn flashcard đến hạn", minutes: m, href: "review", ready: true });

  // 1. Giai đoạn học bài: rải các khối vào từng ngày theo quỹ phút
  let ci = 0;
  for (const d of learnDates) {
    const tasks: PlanTask[] = [reviewTask()];
    let left = lessonBudget;
    while (ci < chunks.length && left > 0) {
      const c = chunks[ci];
      const take = Math.min(c.minutes, left);
      tasks.push({
        kind: "lesson",
        label: `${c.lesson.title} — ${STEP_LABEL[c.step]}${take < c.minutes ? " (tiếp tục)" : ""}`,
        minutes: take,
        lessonId: c.lesson.id,
        step: c.step,
        href: hrefFor(c),
        ready: c.lesson.hasContent,
      });
      left -= take;
      if (take >= c.minutes) ci++;
      else chunks[ci] = { ...c, minutes: c.minutes - take };
    }
    put(d, "learn", tasks);
  }
  // Nếu vẫn còn khối chưa xếp (không đủ ngày) — dồn vào các ngày luyện thi đầu tiên
  const overflow: Chunk[] = chunks.slice(ci);

  // 2. Giai đoạn luyện thi: xoay vòng kỹ năng, thi thử định kỳ
  const rotation: { label: string; href: string; kind: TaskKind }[] = [
    { label: "Luyện Nghe (theo phần thi)", href: "practice", kind: "practice" },
    { label: "Luyện Đọc (theo phần thi)", href: "practice", kind: "practice" },
    ...(input.skills?.writing !== false ? [{ label: "Luyện Viết: 1 bài + chấm AI", href: "practice", kind: "practice" as const }] : []),
    ...(input.skills?.speaking !== false ? [{ label: "Luyện Nói: 1 đề với giám khảo", href: "speaking", kind: "practice" as const }] : []),
    { label: "Luyện lại Sổ lỗi sai", href: "mistakes", kind: "mistakes" },
  ];
  let ri = 0;
  let mi = 0;
  const mockIds = input.mockIds?.length ? input.mockIds : ["mock-01"];
  practiceDates.forEach((d, i) => {
    const remaining = practiceDates.length - i;
    const mockEvery = remaining <= 28 ? 7 : 14;
    const isMock = input.hasMock && i > 0 && (practiceDates.length - 1 - i) % mockEvery === 0;
    const tasks: PlanTask[] = [reviewTask()];
    if (overflow.length) {
      const c = overflow.shift() as Chunk;
      tasks.push({ kind: "lesson", label: `${c.lesson.title} — ${STEP_LABEL[c.step]}`, minutes: Math.min(c.minutes, lessonBudget), lessonId: c.lesson.id, step: c.step, href: hrefFor(c), ready: c.lesson.hasContent });
    }
    if (isMock) tasks.push({ kind: "mock", label: "Thi thử đủ 4 kỹ năng (thi thật)", minutes: Math.max(budget - review, 60), href: `mock/${mockIds[mi++ % mockIds.length]}`, ready: true });
    else {
      const r = rotation[ri++ % rotation.length];
      tasks.push({ kind: r.kind, label: r.label, minutes: lessonBudget, href: r.href, ready: true });
    }
    put(d, "practice", tasks);
  });

  // 3. Nước rút: ôn nhẹ
  finalDates.forEach((d, i) => {
    const last = i === finalDates.length - 1;
    put(d, "final", [reviewTask(), { kind: "light", label: last ? "Xem lại sổ lỗi sai & mẹo làm bài; ngủ sớm" : "Ôn nhẹ: sổ lỗi sai, tổng kết các bài", minutes: Math.min(30, lessonBudget), href: "mistakes", ready: true }]);
  });

  // 4. Ngày thi
  put(examDate, "exam", [{ kind: "exam", label: "NGÀY THI — chúc bạn làm bài tốt!", minutes: 0, href: "", ready: true }]);

  const list = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  const message = !onTrack
    ? `Với ${input.minutesPerDay} phút/ngày bạn sẽ chưa kịp học hết các bài trước giai đoạn luyện thi. Cần khoảng ${requiredMinutes} phút/ngày, hoặc dời ngày thi, hoặc bỏ qua bài đã vững (làm kiểm tra đầu vào).`
    : lessonsLeft === 0
      ? "Bạn đã học xong các bài — dành thời gian cho luyện thi và thi thử."
      : "Bạn đang đi đúng kế hoạch.";

  return { days: list, daysLeft: total, lessonsLeft, requiredMinutes, onTrack, message, phases: { learnDays: learnDates.length, practiceDays: practiceDates.length, finalDays: finalDates.length } };
}

/** Các việc của một ngày (rỗng nếu ngoài kế hoạch). */
export function tasksFor(plan: Plan, date: string): PlanDay | undefined {
  return plan.days.find((d) => d.date === date);
}
