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

/** Kết quả một lần thi thử (F16) hoặc kiểm tra đầu vào (F03). */
export type AttemptResult = {
  scores: Partial<Record<"listening" | "reading" | "writing" | "speaking", number>>;
  raw: Record<string, { correct: number; total: number }>; // theo kỹ năng / phần
  parts: Record<string, { correct: number; total: number }>; // theo phần thi (L1, R2…)
  weakTags: [string, number][]; // [tag lý thuyết, số lỗi]
};

/**
 * Một lần thi. Lưu liên tục (đáp án, phần đang làm, giờ bắt đầu phần) để đóng tab / mất mạng vẫn làm tiếp được.
 * `sectionStartedAt` là mốc thời gian thật (ms) → đồng hồ tính lại đúng khi mở lại.
 */
export type AttemptRecord = {
  id: string;
  kind: "mock" | "placement";
  mockId: string;
  mockName: string;
  mode: "exam" | "relaxed"; // exam = thi thật (khóa phần, tự nộp); relaxed = đề tổng hợp (luyện)
  status: "in_progress" | "submitted";
  startedAt: string;
  finishedAt?: string;
  sections: string[]; // các phần được chọn, theo thứ tự
  sectionIndex: number;
  sectionStartedAt?: number;
  answers: Record<string, unknown>; // id câu → câu trả lời (Response) hoặc id đề viết → bài viết (string)
  clipKeys: Record<string, string[]>; // phần Nói → khóa file ghi âm (IndexedDB)
  sectionSeconds: Record<string, number>; // thời gian thực dùng cho từng phần
  tabLeaves: number; // số lần rời tab khi đang thi
  candidate?: { name: string; code: string };
  result?: AttemptResult;
  writingFeedback?: Record<string, import("../ai/schema").WritingFeedback>;
  speakingFeedback?: import("../ai/speaking").SpeakingFeedback;
};

export type CourseSettings = {
  examDate?: string; // YYYY-MM-DD
  newCardsPerDay: number;
  minutesPerDay: number;
  restDays?: number[]; // ngày nghỉ trong tuần (0 = Chủ nhật … 6 = Thứ bảy) — kế hoạch học bỏ qua
  voice?: string; // giọng đọc bài Nghe (src/lib/audio/voices.ts)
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
  attempts: AttemptRecord;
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
  "attempts",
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
    attempts: {},
  };
}
