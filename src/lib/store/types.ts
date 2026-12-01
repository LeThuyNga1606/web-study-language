/**
 * Dữ liệu NGƯỜI HỌC (plan.md mục 9 — bản "lưu trên máy trước, đồng bộ sau").
 * Mỗi khóa một kho riêng (tách biệt 2 khóa). Mỗi bản ghi có `updatedAt` để đồng bộ Supabase
 * theo nguyên tắc "bản sửa sau cùng thắng" từng bản ghi.
 */

export type Stamp = { updatedAt: string };

export type StepKey = "theory" | "exercises" | "apply" | "summary";

export type LessonProgress = {
  steps: Partial<Record<StepKey, boolean>>;
  bestScore?: number; // % bài tập
  lastScore?: number;
  attempts?: number;
  drafts?: Record<string, string>; // bài viết áp dụng đang làm dở
  checklist?: Record<string, number[]>;
};

/** Sổ lỗi sai (F12). Khóa = id câu (hoặc câu con trong bài đọc). */
export type MistakeRecord = {
  questionId: string;
  lessonId?: string;
  tags: string[];
  skill?: string;
  count: number; // số lần sai
  correctStreak: number; // số lần đúng liên tiếp sau lần sai gần nhất
  resolved: boolean; // đúng 2 lần liên tiếp → đã khắc phục
  lastWrongAt: string;
};

/** Thẻ FSRS đã tuần tự hóa (ngày dạng ISO). */
export type SerializedFsrs = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number; // 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review?: string;
};

/** Thẻ ôn tập (F11). id: "v:<vocabId>" hoặc "m:<questionId>". */
export type CardRecord = {
  id: string;
  kind: "vocab" | "mistake";
  refId: string;
  lessonId?: string;
  order: number; // thứ tự giới thiệu thẻ mới
  fsrs: SerializedFsrs;
  introducedAt?: string; // lần đầu ôn
  suspended?: boolean;
};

/** Thống kê theo điểm lý thuyết (mức thành thạo — mục 7.3e, F21). */
export type TheoryStat = { correct: number; wrong: number; aiErrors: number };

/** Thống kê theo kỹ năng (biểu đồ dashboard). */
export type SkillStat = { correct: number; wrong: number };

/** Nhật ký học theo ngày (streak, số phút). Khóa = "YYYY-MM-DD" giờ máy. */
export type DayLog = { seconds: number; answers: number; reviews: number; newCards: number };

/** Một lần nộp bài Viết được AI chấm (F08/F09/F13). Khóa = id lần nộp. */
export type WritingRecord = {
  id: string;
  taskId: string; // id đề (bài tập áp dụng hoặc đề luyện thi)
  source: "apply" | "practice";
  lessonId?: string;
  examPart?: string;
  text: string;
  feedback: import("../ai/schema").WritingFeedback;
  createdAt: string;
};

/** Một lần luyện Nói được AI chấm (F14). File ghi âm nằm trong IndexedDB của máy (audioKeys), không đồng bộ. */
export type SpeakingRecord = {
  id: string;
  taskId: string; // id đề nói, hoặc "shadow:<mã câu>"
  mode: "answer" | "shadow" | "examiner";
  examPart?: string;
  audioKeys: string[];
  durationSec: number;
  feedback?: import("../ai/speaking").SpeakingFeedback;
  shadow?: import("../ai/speaking").ShadowFeedback;
  createdAt: string;
};

export type CourseSettings = {
  examDate?: string; // YYYY-MM-DD
  newCardsPerDay: number;
  minutesPerDay: number;
};

export const DEFAULT_SETTINGS: CourseSettings = { newCardsPerDay: 20, minutesPerDay: 45 };

export type Collections = {
  lessons: LessonProgress;
  mistakes: MistakeRecord;
  cards: CardRecord;
  theoryStats: TheoryStat;
  skillStats: SkillStat;
  studyLog: DayLog;
  settings: CourseSettings;
  writings: WritingRecord;
  speakings: SpeakingRecord;
};

export type CollectionName = keyof Collections;

export const COLLECTIONS: CollectionName[] = [
  "lessons",
  "mistakes",
  "cards",
  "theoryStats",
  "skillStats",
  "studyLog",
  "settings",
  "writings",
  "speakings",
];

export type CourseData = {
  version: 2;
} & { [K in CollectionName]: Record<string, Collections[K] & Stamp> };

export function emptyCourseData(): CourseData {
  return {
    version: 2,
    lessons: {},
    mistakes: {},
    cards: {},
    theoryStats: {},
    skillStats: {},
    studyLog: {},
    settings: {},
    writings: {},
    speakings: {},
  };
}
