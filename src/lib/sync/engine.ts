import type { CollectionName, CourseData, Stamp } from "../store/types";

/**
 * Thuật toán đồng bộ (không phụ thuộc Supabase để kiểm thử được):
 * 1. Tải về các bản ghi máy chủ thay đổi sau `lastPullAt` → áp dụng nếu mới hơn bản trên máy.
 * 2. Đẩy lên các bản ghi "dirty" (đã sửa trên máy, chưa đồng bộ).
 * 3. Bỏ khỏi danh sách dirty những bản ghi đã đẩy mà không bị sửa thêm trong lúc đẩy.
 */

export type RemoteRow = {
  course_id: string;
  collection: string;
  record_id: string;
  data: Stamp;
  server_updated_at: string;
};

export type PushRow = {
  user_id: string;
  course_id: string;
  collection: string;
  record_id: string;
  data: Stamp;
};

export interface SyncBackend {
  pull(courseId: string, since: string | undefined): Promise<RemoteRow[]>;
  push(rows: PushRow[]): Promise<void>;
}

export interface LocalSide {
  read(): CourseData;
  meta(): { dirty: string[]; lastPullAt?: string };
  setMeta(m: { dirty: string[]; lastPullAt?: string }): void;
  applyRemote(rows: { collection: string; recordId: string; data: Stamp }[]): number;
}

export type SyncResult = { pulled: number; applied: number; pushed: number };

export async function syncCourse(courseId: string, userId: string, backend: SyncBackend, local: LocalSide): Promise<SyncResult> {
  // 1. Tải về
  const meta0 = local.meta();
  const remote = await backend.pull(courseId, meta0.lastPullAt);
  const applied = local.applyRemote(remote.map((r) => ({ collection: r.collection, recordId: r.record_id, data: r.data })));
  const lastPullAt = remote.reduce((m, r) => (r.server_updated_at > m ? r.server_updated_at : m), meta0.lastPullAt ?? "");
  local.setMeta({ ...local.meta(), lastPullAt: lastPullAt || undefined });

  // 2. Đẩy lên
  const data = local.read();
  const keys = [...new Set(local.meta().dirty)];
  const rows: PushRow[] = [];
  const pushedStamp = new Map<string, string>();
  for (const key of keys) {
    const [collection, ...rest] = key.split("/");
    const recordId = rest.join("/");
    const rec = (data[collection as CollectionName] as Record<string, Stamp> | undefined)?.[recordId];
    if (!rec) continue;
    rows.push({ user_id: userId, course_id: courseId, collection, record_id: recordId, data: rec });
    pushedStamp.set(key, rec.updatedAt);
  }
  for (let i = 0; i < rows.length; i += 500) await backend.push(rows.slice(i, i + 500));

  // 3. Dọn danh sách dirty
  const after = local.read();
  const stillDirty = local.meta().dirty.filter((key) => {
    if (!pushedStamp.has(key) && keys.includes(key)) return false; // bản ghi không còn tồn tại
    if (!pushedStamp.has(key)) return true; // mới bị sửa trong lúc đẩy
    const [collection, ...rest] = key.split("/");
    const cur = (after[collection as CollectionName] as Record<string, Stamp> | undefined)?.[rest.join("/")];
    return cur?.updatedAt !== pushedStamp.get(key);
  });
  local.setMeta({ ...local.meta(), dirty: [...new Set(stillDirty)] });

  return { pulled: remote.length, applied, pushed: rows.length };
}
