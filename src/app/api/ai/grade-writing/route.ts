import { createClient } from "@supabase/supabase-js";
import { buildWritingPrompt } from "@/lib/ai/prompts";
import { activeProvider, AiUnavailableError, gradeWithClaude, gradeWithGemini } from "@/lib/ai/providers";
import { countWords, GradeWritingRequestSchema, normalizeFeedback, type WritingFeedback } from "@/lib/ai/schema";

/**
 * POST /api/ai/grade-writing — chấm bài Viết bằng AI (plan.md 11.2).
 * Bảo vệ: khi đã cấu hình Supabase, bắt buộc gửi kèm phiên đăng nhập (Bearer token)
 * — tránh người lạ dùng hết hạn mức AI. Giới hạn số lần chấm/ngày: AI_DAILY_LIMIT (mặc định 40).
 */
export const maxDuration = 60;

const usage = new Map<string, { day: string; count: number }>();
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 40);

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function currentUser(request: Request): Promise<{ id: string } | null | "not-required"> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return "not-required"; // chạy trên máy, chưa bật Supabase
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? null : { id: data.user.id };
}

export async function POST(request: Request) {
  const provider = activeProvider();
  if (!provider)
    return json({ error: "Chưa bật AI chấm bài trên máy chủ (thiếu AI_PROVIDER / API key)." }, 503);

  const user = await currentUser(request);
  if (user === null) return json({ error: "Cần đăng nhập (Cài đặt → Tài khoản) để dùng AI chấm bài." }, 401);
  const userKey = user === "not-required" ? "local" : user.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }
  const parsed = GradeWritingRequestSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Dữ liệu bài viết không hợp lệ.", issues: parsed.error.issues.slice(0, 5) }, 400);
  const req = parsed.data;

  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(userKey);
  const count = u?.day === day ? u.count : 0;
  if (count >= DAILY_LIMIT) return json({ error: `Đã dùng hết ${DAILY_LIMIT} lượt chấm hôm nay. Thử lại vào ngày mai.` }, 429);

  const { system, user: userPrompt } = buildWritingPrompt(req);
  try {
    const result = provider === "claude" ? await gradeWithClaude(system, userPrompt) : await gradeWithGemini(system, userPrompt);
    usage.set(userKey, { day, count: count + 1 });
    const feedback: WritingFeedback = {
      ...normalizeFeedback(
        result.output,
        req.theory.map((t) => t.id),
      ),
      provider: result.provider,
      model: result.model,
      gradedAt: new Date().toISOString(),
      wordCount: countWords(req.text, req.course),
    };
    return json({ feedback });
  } catch (e) {
    if (e instanceof AiUnavailableError) return json({ error: e.message }, 503);
    console.error("grade-writing failed", e);
    return json({ error: "Lỗi không mong đợi khi chấm bài." }, 500);
  }
}
