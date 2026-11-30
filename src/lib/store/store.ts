"use client";

import { useSyncExternalStore } from "react";
import { COLLECTIONS, emptyCourseData, type CollectionName, type CourseData, type Stamp } from "./types";

/**
 * Kho dữ liệu trên máy (localStorage) — mỗi khóa một khóa lưu trữ riêng.
 * - Đọc 1 lần rồi giữ trong bộ nhớ (snapshot ổn định cho React).
 * - Mọi thay đổi đi qua `mutate()` → tự gắn updatedAt + đánh dấu "chưa đồng bộ" (dirty).
 * - `applyRemote()` dùng cho đồng bộ: nhận bản ghi từ Supabase, không đánh dấu dirty.
 */

const DATA_KEY = (courseId: string) => `wsl:v2:${courseId}`;
const META_KEY = (courseId: string) => `wsl:v2-meta:${courseId}`;
const LEGACY_KEY = (courseId: string) => `wsl:v1:${courseId}`;
const EVENT = "wsl-store";

export type SyncMeta = { dirty: string[]; lastPullAt?: string };

const cache = new Map<string, CourseData>();

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* hết dung lượng / bị chặn — dữ liệu vẫn còn trong bộ nhớ phiên này */
  }
}

/** Chuyển dữ liệu GĐ 1 (wsl:v1, lỗi sai nằm trong từng bài) sang cấu trúc mới. */
function migrateV1(courseId: string): CourseData | null {
  const raw = safeGet(LEGACY_KEY(courseId));
  if (!raw) return null;
  try {
    const old = JSON.parse(raw) as {
      lessons: Record<string, { mistakes?: Record<string, { questionId: string; tags: string[]; count: number; lastAt: string }> } & Record<string, unknown>>;
    };
    const data = emptyCourseData();
    const now = new Date().toISOString();
    const dirty: string[] = [];
    for (const [lessonId, l] of Object.entries(old.lessons ?? {})) {
      const { mistakes, updatedAt, ...rest } = l as Record<string, unknown> & { mistakes?: Record<string, { questionId: string; tags: string[]; count: number; lastAt: string }> };
      data.lessons[lessonId] = { steps: {}, ...(rest as object), updatedAt: (updatedAt as string) ?? now };
      dirty.push(`lessons/${lessonId}`);
      for (const m of Object.values(mistakes ?? {})) {
        data.mistakes[m.questionId] = {
          questionId: m.questionId,
          lessonId,
          tags: m.tags,
          count: m.count,
          correctStreak: 0,
          resolved: false,
          lastWrongAt: m.lastAt,
          updatedAt: m.lastAt ?? now,
        };
        dirty.push(`mistakes/${m.questionId}`);
      }
    }
    safeSet(DATA_KEY(courseId), JSON.stringify(data));
    writeMeta(courseId, { dirty });
    try {
      localStorage.removeItem(LEGACY_KEY(courseId));
    } catch {
      /* bỏ qua */
    }
    return data;
  } catch {
    return null;
  }
}

export function readCourse(courseId: string): CourseData {
  const hit = cache.get(courseId);
  if (hit) return hit;
  let data: CourseData | null = null;
  const raw = safeGet(DATA_KEY(courseId));
  if (raw) {
    lastWritten.set(courseId, raw);
    try {
      data = { ...emptyCourseData(), ...(JSON.parse(raw) as CourseData) };
    } catch {
      data = null;
    }
  }
  data ??= migrateV1(courseId) ?? emptyCourseData();
  cache.set(courseId, data);
  return data;
}

const metaCache = new Map<string, SyncMeta>();

export function readMeta(courseId: string): SyncMeta {
  const hit = metaCache.get(courseId);
  if (hit) return hit;
  let meta: SyncMeta;
  try {
    const text = safeGet(META_KEY(courseId));
    if (text !== null) lastWrittenMeta.set(courseId, text);
    const raw = JSON.parse(text ?? "{}") as Partial<SyncMeta>;
    meta = { ...raw, dirty: raw.dirty ?? [] };
  } catch {
    meta = { dirty: [] };
  }
  metaCache.set(courseId, meta);
  return meta;
}

export function writeMeta(courseId: string, meta: SyncMeta) {
  metaCache.set(courseId, meta);
  const json = JSON.stringify(meta);
  lastWrittenMeta.set(courseId, json);
  safeSet(META_KEY(courseId), json);
}

/** Chuỗi JSON mình ghi gần nhất cho mỗi khóa — để biết localStorage có bị nơi khác sửa không. */
const lastWritten = new Map<string, string>();
const lastWrittenMeta = new Map<string, string>();

function refreshIfChanged(courseId: string) {
  const raw = safeGet(DATA_KEY(courseId));
  if (raw !== null && cache.has(courseId) && raw !== lastWritten.get(courseId)) cache.delete(courseId);
  const rawMeta = safeGet(META_KEY(courseId));
  if (rawMeta !== null && metaCache.has(courseId) && rawMeta !== lastWrittenMeta.get(courseId)) metaCache.delete(courseId);
}

function commit(courseId: string, data: CourseData) {
  cache.set(courseId, data);
  const json = JSON.stringify(data);
  lastWritten.set(courseId, json);
  safeSet(DATA_KEY(courseId), json);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export type Touch = <C extends CollectionName>(collection: C, id: string) => void;

/**
 * Sửa dữ liệu một khóa. `fn` nhận bản nháp (đã sao chép) và hàm `touch(collection, id)`
 * — gọi `touch` cho mọi bản ghi đã sửa để gắn updatedAt và đánh dấu cần đồng bộ.
 */
export function mutate(courseId: string, fn: (draft: CourseData, touch: Touch) => void) {
  // Có nơi khác (tab/cửa sổ khác) đã ghi → đọc lại trước khi sửa, tránh ghi đè bằng bản cũ trong bộ nhớ
  refreshIfChanged(courseId);
  const draft = structuredClone(readCourse(courseId));
  const touched = new Set<string>();
  const now = new Date().toISOString();
  const touch: Touch = (collection, id) => {
    const rec = draft[collection][id] as Stamp | undefined;
    if (rec) rec.updatedAt = now;
    touched.add(`${collection}/${id}`);
  };
  fn(draft, touch);
  commit(courseId, draft);
  if (touched.size) {
    const meta = readMeta(courseId);
    writeMeta(courseId, { ...meta, dirty: [...new Set([...meta.dirty, ...touched])] });
    if (typeof window !== "undefined") window.dispatchEvent(new Event("wsl-dirty"));
  }
}

/**
 * Nhận bản ghi từ máy chủ: chỉ ghi đè khi bản từ xa mới hơn (theo updatedAt).
 * Trả về số bản ghi đã áp dụng.
 */
export function applyRemote(
  courseId: string,
  rows: { collection: string; recordId: string; data: Stamp }[],
): number {
  if (!rows.length) return 0;
  refreshIfChanged(courseId);
  const draft = structuredClone(readCourse(courseId));
  let applied = 0;
  for (const r of rows) {
    if (!(COLLECTIONS as string[]).includes(r.collection)) continue;
    const coll = draft[r.collection as CollectionName] as Record<string, Stamp>;
    const local = coll[r.recordId];
    if (!local || (r.data.updatedAt ?? "") > (local.updatedAt ?? "")) {
      coll[r.recordId] = r.data;
      applied++;
    }
  }
  if (applied) commit(courseId, draft);
  return applied;
}

/** Ghi đè toàn bộ dữ liệu một khóa (khôi phục bản sao lưu). Mọi bản ghi được đánh dấu cần đồng bộ. */
export function replaceCourse(courseId: string, data: CourseData) {
  const full = { ...emptyCourseData(), ...data, version: 2 as const };
  commit(courseId, full);
  const dirty = COLLECTIONS.flatMap((c) => Object.keys(full[c]).map((id) => `${c}/${id}`));
  writeMeta(courseId, { dirty });
}

function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    // Tab khác thay đổi dữ liệu → xóa cache để đọc lại
    if (e.key?.startsWith("wsl:v2:")) cache.delete(e.key.slice("wsl:v2:".length));
    if (e.key?.startsWith("wsl:v2-meta:")) metaCache.delete(e.key.slice("wsl:v2-meta:".length));
    callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/** Dữ liệu một khóa, tự cập nhật khi thay đổi. `null` khi đang render trên server. */
export function useCourseData(courseId: string): CourseData | null {
  return useSyncExternalStore(
    subscribe,
    () => readCourse(courseId),
    () => null,
  );
}

/** Ngày hôm nay theo giờ máy: "YYYY-MM-DD". */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
