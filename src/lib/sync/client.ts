"use client";

import { useSyncExternalStore } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { COURSES } from "../courses";
import { applyRemote, readCourse, readMeta, writeMeta } from "../store/store";
import { syncCourse, type RemoteRow, type SyncBackend } from "./engine";

/**
 * Kết nối Supabase (đăng nhập + đồng bộ). Chỉ bật khi có biến môi trường:
 *   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY  (xem README / .env.example)
 * Không có → web vẫn chạy bình thường, dữ liệu chỉ lưu trên máy.
 */

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const syncConfigured = !!(SB_URL && SB_KEY);

/** Thư viện Supabase (~64 KB nén) chỉ tải khi cần — không làm chậm lần hiển thị đầu tiên của trang. */
let client: Promise<SupabaseClient> | null = null;
export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!syncConfigured) return null;
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SB_URL!, SB_KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  );
  return client;
}

/* ------------------------------ Trạng thái ------------------------------ */

export type SyncStatus = {
  configured: boolean;
  user: Pick<User, "id" | "email"> | null;
  state: "idle" | "syncing" | "error" | "offline";
  lastSyncAt?: string;
  error?: string;
};

let status: SyncStatus = { configured: syncConfigured, user: null, state: "idle" };
const listeners = new Set<() => void>();
function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => status,
  );
}

/* ------------------------------- Đồng bộ ------------------------------- */

function backendFor(sb: SupabaseClient): SyncBackend {
  return {
    async pull(courseId, since) {
      const out: RemoteRow[] = [];
      for (let from = 0; ; from += 1000) {
        let q = sb
          .from("sync_records")
          .select("course_id, collection, record_id, data, server_updated_at")
          .eq("course_id", courseId)
          .order("server_updated_at", { ascending: true })
          .range(from, from + 999);
        if (since) q = q.gt("server_updated_at", since);
        const { data, error } = await q;
        if (error) throw error;
        out.push(...(data as RemoteRow[]));
        if (!data || data.length < 1000) break;
      }
      return out;
    },
    async push(rows) {
      const { error } = await sb.from("sync_records").upsert(rows, { onConflict: "user_id,course_id,collection,record_id" });
      if (error) throw error;
    },
  };
}

let running: Promise<void> | null = null;

export function syncNow(): Promise<void> {
  if (!syncConfigured || !status.user) return Promise.resolve();
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    setStatus({ state: "offline" });
    return Promise.resolve();
  }
  running ??= (async () => {
    setStatus({ state: "syncing", error: undefined });
    try {
      const sb = (await getSupabase())!;
      for (const { id } of Object.values(COURSES)) {
        await syncCourse(id, status.user!.id, backendFor(sb), {
          read: () => readCourse(id),
          meta: () => readMeta(id),
          setMeta: (m) => writeMeta(id, m),
          applyRemote: (rows) => applyRemote(id, rows),
        });
      }
      setStatus({ state: "idle", lastSyncAt: new Date().toISOString() });
    } catch (e) {
      setStatus({ state: "error", error: (e as Error).message ?? String(e) });
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Gọi 1 lần ở gốc ứng dụng: theo dõi đăng nhập + tự đồng bộ định kỳ / khi có mạng / khi rời trang. */
export function startSync(): () => void {
  if (!syncConfigured) return () => {};
  let stopped = false;
  let unsubscribe = () => {};
  void getSupabase().then((sb) => {
    if (!sb || stopped) return;
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ? { id: session.user.id, email: session.user.email } : null;
      const changed = user?.id !== status.user?.id;
      setStatus({ user });
      if (user && changed) void syncNow();
    });
    unsubscribe = () => sub.subscription.unsubscribe();
  });

  let timer: ReturnType<typeof setTimeout> | null = null;
  const soon = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 5_000); // gom nhiều thay đổi liên tiếp
  };
  const onVisibility = () => document.visibilityState === "hidden" && void syncNow();
  const onOnline = () => void syncNow();
  const interval = setInterval(() => void syncNow(), 120_000);

  window.addEventListener("wsl-dirty", soon);
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    stopped = true;
    unsubscribe();
    if (timer) clearTimeout(timer);
    clearInterval(interval);
    window.removeEventListener("wsl-dirty", soon);
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/* ------------------------------- Đăng nhập ------------------------------- */

export async function sendLoginEmail(email: string) {
  const sb = await getSupabase();
  if (!sb) throw new Error("Chưa cấu hình Supabase");
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/` },
  });
  if (error) throw error;
}

export async function verifyLoginCode(email: string, token: string) {
  const sb = await getSupabase();
  if (!sb) throw new Error("Chưa cấu hình Supabase");
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}

export async function signOut() {
  await (await getSupabase())?.auth.signOut();
  setStatus({ user: null, state: "idle" });
}
