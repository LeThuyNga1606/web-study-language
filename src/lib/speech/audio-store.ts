"use client";

/**
 * Lưu file ghi âm trong IndexedDB của trình duyệt (chỉ trên máy này — không đồng bộ, không tốn dung lượng Supabase).
 * Kết quả chấm (chữ) vẫn được đồng bộ qua kho dữ liệu chung.
 */
const DB = "wsl-audio";
const STORE = "clips";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveClip(key: string, blob: Blob) {
  try {
    await tx("readwrite", (s) => s.put(blob, key));
  } catch {
    /* hết dung lượng / chế độ ẩn danh — bỏ qua, chỉ mất khả năng nghe lại */
  }
}

export async function loadClip(key: string): Promise<Blob | null> {
  try {
    return ((await tx("readonly", (s) => s.get(key))) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}
