import { describe, expect, it } from "vitest";
import { addDays, buildPlan, diffDays, tasksFor, type PlanLesson } from "@/lib/plan/schedule";

const lesson = (id: string, kind: PlanLesson["kind"] = "unit", over: Partial<PlanLesson> = {}): PlanLesson => ({ id, title: id, kind, hasContent: true, done: false, steps: {}, ...over });
const lessons = (n: number) => Array.from({ length: n }, (_, i) => lesson(`u${String(i + 1).padStart(2, "0")}`));

const base = { today: "2026-12-01", examDate: "2027-06-20", minutesPerDay: 60, hasMock: true };

describe("ngày tháng", () => {
  it("cộng/trừ ngày không lệch theo múi giờ", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(diffDays("2026-12-01", "2027-06-20")).toBe(201);
  });
});

describe("buildPlan()", () => {
  it("lập kế hoạch đủ các giai đoạn, ngày thi ở cuối, 3 ngày cuối là nước rút", () => {
    const p = buildPlan({ ...base, lessons: lessons(16) });
    expect(p.daysLeft).toBe(201);
    expect(p.days.at(-1)).toMatchObject({ date: "2027-06-20", phase: "exam" });
    expect(p.days.filter((d) => d.phase === "final")).toHaveLength(3);
    expect(p.phases.learnDays + p.phases.practiceDays + p.phases.finalDays).toBe(201);
    expect(p.onTrack).toBe(true);
    // ngày đầu: ôn flashcard + học bài đầu tiên
    const first = tasksFor(p, "2026-12-01")!;
    expect(first.phase).toBe("learn");
    expect(first.tasks[0].kind).toBe("review");
    expect(first.tasks[1]).toMatchObject({ kind: "lesson", lessonId: "u01", step: "theory", href: "learn/u01" });
  });

  it("mỗi ngày không vượt quỹ phút (trừ ngày thi thử)", () => {
    const p = buildPlan({ ...base, lessons: lessons(16) });
    for (const d of p.days.filter((x) => x.phase === "learn")) expect(d.minutes).toBeLessThanOrEqual(60);
  });

  it("xếp đủ MỌI bước của MỌI bài (không sót, không trùng)", () => {
    const p = buildPlan({ ...base, lessons: lessons(5) });
    const steps = p.days.flatMap((d) => d.tasks).filter((t) => t.kind === "lesson");
    const names = new Set(steps.map((t) => `${t.lessonId}:${t.step}`));
    expect(names.size).toBe(5 * 4);
    expect(steps.reduce((n, t) => n + t.minutes, 0)).toBe(5 * (30 + 25 + 25 + 10));
  });

  it("bài đã làm xong / bước đã xong không xếp lại; bài chiến thuật là 1 khối", () => {
    const ls = [lesson("u01", "unit", { done: true }), lesson("u02", "unit", { steps: { theory: true, exercises: true } }), lesson("s1", "strategy")];
    const p = buildPlan({ ...base, lessons: ls });
    const tasks = p.days.flatMap((d) => d.tasks).filter((t) => t.kind === "lesson");
    // một khối có thể bị chia sang 2 ngày ("tiếp tục") → so theo bước duy nhất + tổng số phút
    expect([...new Set(tasks.map((t) => `${t.lessonId}:${t.step}`))]).toEqual(["u02:apply", "u02:summary", "s1:strategy"]);
    expect(tasks.reduce((n, t) => n + t.minutes, 0)).toBe(25 + 10 + 40);
    expect(p.lessonsLeft).toBe(2);
  });

  it("học chậm → kế hoạch tự dồn việc và cảnh báo cần bao nhiêu phút/ngày", () => {
    const p = buildPlan({ today: "2027-05-20", examDate: "2027-06-20", minutesPerDay: 30, hasMock: true, lessons: lessons(16) });
    expect(p.onTrack).toBe(false);
    expect(p.requiredMinutes).toBeGreaterThan(60);
    expect(p.message).toContain("phút/ngày");
    expect(p.days.at(-1)!.phase).toBe("exam");
  });

  it("ngày nghỉ trong tuần được bỏ qua", () => {
    const p = buildPlan({ ...base, restDays: [0], lessons: lessons(3) });
    const sundays = p.days.filter((d) => new Date(d.date + "T00:00:00Z").getUTCDay() === 0 && d.phase !== "exam");
    expect(sundays.length).toBeGreaterThan(20);
    expect(sundays.every((d) => d.phase === "rest")).toBe(true);
  });

  it("thi thử định kỳ: mỗi tuần trong tháng cuối, không có khi không có đề", () => {
    const withMock = buildPlan({ ...base, lessons: lessons(2) });
    const mocks = withMock.days.filter((d) => d.tasks.some((t) => t.kind === "mock"));
    expect(mocks.length).toBeGreaterThanOrEqual(6);
    const last28 = mocks.filter((d) => diffDays(d.date, base.examDate) <= 28);
    expect(last28.length).toBeGreaterThanOrEqual(3);
    expect(buildPlan({ ...base, hasMock: false, lessons: lessons(2) }).days.some((d) => d.tasks.some((t) => t.kind === "mock"))).toBe(false);
  });

  it("thi trong vài ngày tới vẫn lập được; ngày thi đã qua → kế hoạch rỗng", () => {
    const soon = buildPlan({ today: "2027-06-15", examDate: "2027-06-18", minutesPerDay: 45, hasMock: true, lessons: lessons(4) });
    expect(soon.days.at(-1)!.phase).toBe("exam");
    expect(soon.days.length).toBe(4);
    const past = buildPlan({ ...base, today: "2027-07-01", lessons: lessons(2) });
    expect(past.days).toHaveLength(0);
    expect(past.message).toContain("đã qua");
  });
});

describe("đề thi thử luân phiên", () => {
  it("các lần thi thử dùng lần lượt mọi đề", () => {
    const p = buildPlan({ ...base, mockIds: ["mock-01", "mock-02", "mock-03"], lessons: lessons(2) });
    const hrefs = p.days.flatMap((d) => d.tasks).filter((t) => t.kind === "mock").map((t) => t.href);
    expect(hrefs.slice(0, 4)).toEqual(["mock/mock-01", "mock/mock-02", "mock/mock-03", "mock/mock-01"]);
  });
});
