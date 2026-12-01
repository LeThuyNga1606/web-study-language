import { createClient } from "@supabase/supabase-js";

/**
 * Bảo vệ API AI (dùng chung chấm Viết & chấm Nói):
 * - Khi đã cấu hình Supabase: bắt buộc gửi phiên đăng nhập (Bearer token) — người lạ không dùng được hạn mức AI.
 * - Giới hạn số lần gọi AI mỗi ngày (AI_DAILY_LIMIT, mặc định 40) — đếm trong bộ nhớ của server.
 */

const usage = new Map<string, { day: string; count: number }>();

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Trả về mã người dùng ("local" khi chạy trên máy chưa bật Supabase) hoặc Response lỗi. */
export async function requireUser(request: Request): Promise<string | Response> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return "local";
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Cần đăng nhập (Cài đặt → Tài khoản) để dùng AI chấm bài." }, 401);
  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? json({ error: "Phiên đăng nhập hết hạn, hãy đăng nhập lại." }, 401) : data.user.id;
}

/** Kiểm tra còn lượt; trả về hàm "ghi nhận đã dùng 1 lượt" hoặc Response lỗi 429. */
export function takeQuota(userKey: string): (() => void) | Response {
  const limit = Number(process.env.AI_DAILY_LIMIT ?? 40);
  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(userKey);
  const count = u?.day === day ? u.count : 0;
  if (count >= limit) return json({ error: `Đã dùng hết ${limit} lượt chấm AI hôm nay. Thử lại vào ngày mai.` }, 429);
  return () => usage.set(userKey, { day, count: count + 1 });
}
