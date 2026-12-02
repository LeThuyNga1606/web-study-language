"use client";

import { mutate, readCourse, todayKey, useCourseData, type Touch } from "./store";
import { DEFAULT_SETTINGS, type CardRecord, type CourseData, type CourseSettings, type LessonProgress, type AttemptRecord, type SpeakingRecord, type StepKey, type WritingRecord } from "./types";
import { newFsrs, review, type Grade } from "../srs";

/** Một kết quả chấm nhỏ nhất (câu đơn hoặc câu con). */
export type AnswerResult = { questionId: string; tags: string[]; skill?: string; correct: boolean };

const emptyLesson = (): LessonProgress => ({ steps: {} });

function ensureDay(d: CourseData, touch: Touch, key = todayKey()) {
  d.studyLog[key] ??= { seconds: 0, answers: 0, reviews: 0, newCards: 0, updatedAt: "" };
  touch("studyLog", key);
  return d.studyLog[key];
}

function updateLessonIn(d: CourseData, touch: Touch, lessonId: string, fn: (p: LessonProgress) => LessonProgress) {
  const { updatedAt: _ignored, ...cur } = d.lessons[lessonId] ?? { ...emptyLesson(), updatedAt: "" };
  void _ignored;
  d.lessons[lessonId] = { ...fn({ ...emptyLesson(), ...cur }), updatedAt: "" };
  touch("lessons", lessonId);
}

/* ------------------------------ Tiến độ bài ------------------------------ */

export function updateLesson(courseId: string, lessonId: string, fn: (p: LessonProgress) => LessonProgress) {
  mutate(courseId, (d, touch) => updateLessonIn(d, touch, lessonId, fn));
}

export function markStep(courseId: string, lessonId: string, step: StepKey) {
  updateLesson(courseId, lessonId, (p) => ({ ...p, steps: { ...p.steps, [step]: true } }));
}

/** Bài đã hoàn thành theo điều kiện mở khóa (plan.md mục 5): xong 4 bước, bài tập ≥70%. */
export function isLessonDone(p: LessonProgress | undefined): boolean {
  return !!p && !!p.steps.theory && !!p.steps.exercises && !!p.steps.apply && !!p.steps.summary;
}

/* ------------------------- Kết quả làm bài / lỗi sai ------------------------- */

function applyAnswers(d: CourseData, touch: Touch, results: AnswerResult[], lessonId?: string) {
  const now = new Date().toISOString();
  const day = ensureDay(d, touch);
  day.answers += results.length;
  let order = Object.keys(d.cards).length;

  for (const r of results) {
    // Mức thành thạo theo điểm lý thuyết
    for (const tag of new Set(r.tags)) {
      const s = (d.theoryStats[tag] ??= { correct: 0, wrong: 0, aiErrors: 0, updatedAt: "" });
      if (r.correct) s.correct++;
      else s.wrong++;
      touch("theoryStats", tag);
    }
    // Theo kỹ năng
    if (r.skill) {
      const s = (d.skillStats[r.skill] ??= { correct: 0, wrong: 0, updatedAt: "" });
      if (r.correct) s.correct++;
      else s.wrong++;
      touch("skillStats", r.skill);
    }
    // Sổ lỗi sai
    const m = d.mistakes[r.questionId];
    if (!r.correct) {
      d.mistakes[r.questionId] = {
        questionId: r.questionId,
        lessonId: m?.lessonId ?? lessonId,
        tags: r.tags,
        skill: r.skill,
        count: (m?.count ?? 0) + 1,
        correctStreak: 0,
        resolved: false,
        lastWrongAt: now,
        updatedAt: "",
      };
      touch("mistakes", r.questionId);
      // Thẻ ôn "lỗi sai" (F11) — tạo 1 lần, sai lại thì đưa thẻ về ôn sớm
      const cardId = `m:${r.questionId}`;
      if (!d.cards[cardId]) {
        d.cards[cardId] = { id: cardId, kind: "mistake", refId: r.questionId, lessonId, order: order++, fsrs: newFsrs(), updatedAt: "" };
        touch("cards", cardId);
      }
    } else if (m && !m.resolved) {
      m.correctStreak++;
      if (m.correctStreak >= 2) m.resolved = true;
      touch("mistakes", r.questionId);
    }
  }
}

/** Ghi kết quả các câu lẻ (kiểm tra nhanh, câu tương tự, luyện lại điểm yếu). */
export function recordAnswers(courseId: string, results: AnswerResult[], lessonId?: string) {
  if (!results.length) return;
  mutate(courseId, (d, touch) => applyAnswers(d, touch, results, lessonId));
}

/** Ghi một lần làm bài tập của bài học. */
export function recordExerciseResult(courseId: string, lessonId: string, scorePercent: number, results: AnswerResult[], passed: boolean) {
  mutate(courseId, (d, touch) => {
    applyAnswers(d, touch, results, lessonId);
    updateLessonIn(d, touch, lessonId, (p) => ({
      ...p,
      lastScore: scorePercent,
      bestScore: Math.max(p.bestScore ?? 0, scorePercent),
      attempts: (p.attempts ?? 0) + 1,
      steps: { ...p.steps, exercises: (p.steps.exercises ?? false) || passed },
    }));
  });
}

/* ------------------------------- Thẻ ôn tập ------------------------------- */

/** Thêm thẻ từ vựng (bỏ qua từ đã có). Trả về số thẻ mới thêm. */
export function addVocabCards(courseId: string, items: { vocabId: string; lessonId?: string }[]): number {
  let added = 0;
  mutate(courseId, (d, touch) => {
    let order = Object.keys(d.cards).length;
    for (const it of items) {
      const id = `v:${it.vocabId}`;
      if (d.cards[id]) continue;
      d.cards[id] = { id, kind: "vocab", refId: it.vocabId, lessonId: it.lessonId, order: order++, fsrs: newFsrs(), updatedAt: "" };
      touch("cards", id);
      added++;
    }
  });
  return added;
}

/** Chấm một thẻ (Quên / Khó / Được / Dễ). */
export function reviewCard(courseId: string, cardId: string, grade: Grade) {
  mutate(courseId, (d, touch) => {
    const c = d.cards[cardId] as (CardRecord & { updatedAt: string }) | undefined;
    if (!c) return;
    const day = ensureDay(d, touch);
    day.reviews++;
    if (!c.introducedAt) {
      c.introducedAt = new Date().toISOString();
      day.newCards++;
    }
    c.fsrs = review(c.fsrs, grade);
    touch("cards", cardId);
  });
}

/* ------------------------------- Bài Viết (AI) ------------------------------- */

/**
 * Lưu một lần chấm bài Viết: lỗi AI tìm được cộng vào "aiErrors" của điểm lý thuyết tương ứng
 * (mức thành thạo — plan.md 7.3e); điểm tổng quy về kỹ năng "writing" cho dashboard.
 */
export function recordWriting(courseId: string, rec: WritingRecord) {
  mutate(courseId, (d, touch) => {
    d.writings[rec.id] = { ...rec, updatedAt: "" };
    touch("writings", rec.id);
    for (const e of rec.feedback.errors) {
      if (!e.theoryTag) continue;
      const s = (d.theoryStats[e.theoryTag] ??= { correct: 0, wrong: 0, aiErrors: 0, updatedAt: "" });
      s.aiErrors++;
      touch("theoryStats", e.theoryTag);
    }
    const w = (d.skillStats.writing ??= { correct: 0, wrong: 0, updatedAt: "" });
    w.correct += rec.feedback.overall;
    w.wrong += 10 - rec.feedback.overall;
    touch("skillStats", "writing");
    ensureDay(d, touch).answers += 1;
  });
}

/** Các lần chấm của một đề, mới nhất trước. */
export function writingsFor(d: CourseData | null, taskId: string): WritingRecord[] {
  if (!d) return [];
  return Object.values(d.writings)
    .filter((w) => w.taskId === taskId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* -------------------------------- Bài Nói (AI) -------------------------------- */

/** Lưu một lần luyện Nói: lỗi AI → mức thành thạo lý thuyết; điểm → kỹ năng "speaking" trên dashboard. */
export function recordSpeaking(courseId: string, rec: SpeakingRecord) {
  mutate(courseId, (d, touch) => {
    d.speakings[rec.id] = { ...rec, updatedAt: "" };
    touch("speakings", rec.id);
    for (const e of rec.feedback?.errors ?? []) {
      if (!e.theoryTag) continue;
      const s = (d.theoryStats[e.theoryTag] ??= { correct: 0, wrong: 0, aiErrors: 0, updatedAt: "" });
      s.aiErrors++;
      touch("theoryStats", e.theoryTag);
    }
    const score = rec.feedback ? rec.feedback.overall : rec.shadow ? rec.shadow.accuracy / 10 : null;
    if (score !== null) {
      const sp = (d.skillStats.speaking ??= { correct: 0, wrong: 0, updatedAt: "" });
      sp.correct += score;
      sp.wrong += 10 - score;
      touch("skillStats", "speaking");
    }
    ensureDay(d, touch).answers += 1;
  });
}

export function speakingsFor(d: CourseData | null, taskId: string) {
  if (!d) return [];
  return Object.values(d.speakings)
    .filter((w) => w.taskId === taskId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* -------------------------------- Thi thử / đầu vào -------------------------------- */

export function saveAttempt(courseId: string, rec: AttemptRecord) {
  mutate(courseId, (d, touch) => {
    d.attempts[rec.id] = { ...rec, updatedAt: "" };
    touch("attempts", rec.id);
  });
}

export function updateAttempt(courseId: string, id: string, fn: (a: AttemptRecord) => AttemptRecord) {
  mutate(courseId, (d, touch) => {
    const cur = d.attempts[id];
    if (!cur) return;
    const { updatedAt: _u, ...rest } = cur;
    void _u;
    d.attempts[id] = { ...fn(rest), updatedAt: "" };
    touch("attempts", id);
  });
}

/** Các lần thi của một đề, mới nhất trước. */
export function attemptsFor(d: CourseData | null, mockId: string, kind?: AttemptRecord["kind"]): AttemptRecord[] {
  if (!d) return [];
  return Object.values(d.attempts)
    .filter((a) => a.mockId === mockId && (!kind || a.kind === kind))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/* ------------------------------ Thời gian học ------------------------------ */

export function addStudySeconds(courseId: string, seconds: number) {
  if (seconds <= 0) return;
  mutate(courseId, (d, touch) => {
    ensureDay(d, touch).seconds += seconds;
  });
}

/* --------------------------------- Cài đặt --------------------------------- */

export function getSettings(d: CourseData | null): CourseSettings {
  const { updatedAt: _u, ...s } = d?.settings.main ?? { ...DEFAULT_SETTINGS, updatedAt: "" };
  void _u;
  return { ...DEFAULT_SETTINGS, ...s };
}

export function updateSettings(courseId: string, patch: Partial<CourseSettings>) {
  mutate(courseId, (d, touch) => {
    d.settings.main = { ...getSettings(d), ...patch, updatedAt: "" };
    touch("settings", "main");
  });
}

/* --------------------------------- Hooks --------------------------------- */

export function useLessonProgress(courseId: string, lessonId: string): LessonProgress | null {
  const d = useCourseData(courseId);
  return d ? (d.lessons[lessonId] ?? emptyLesson()) : null;
}

export function useSettings(courseId: string): CourseSettings | null {
  const d = useCourseData(courseId);
  return d ? getSettings(d) : null;
}

/** Số thẻ mới còn được học hôm nay. */
export function newCardsLeftToday(d: CourseData): number {
  return Math.max(0, getSettings(d).newCardsPerDay - (d.studyLog[todayKey()]?.newCards ?? 0));
}

/** Chuỗi ngày học liên tiếp (tính cả hôm nay nếu đã học; nếu hôm nay chưa học thì tính đến hôm qua). */
export function streakDays(d: CourseData, now = new Date()): number {
  const active = (k: string) => {
    const l = d.studyLog[k];
    return !!l && (l.answers > 0 || l.reviews > 0 || l.seconds >= 60);
  };
  const day = new Date(now);
  if (!active(todayKey(day))) day.setDate(day.getDate() - 1);
  let n = 0;
  while (active(todayKey(day))) {
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

export { readCourse };
