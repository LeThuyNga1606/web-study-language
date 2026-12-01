import { buildWritingPrompt } from "@/lib/ai/prompts";
import { activeProvider, AiUnavailableError, gradeWithClaude, gradeWithGemini } from "@/lib/ai/providers";
import { json, requireUser, takeQuota } from "@/lib/ai/guard";
import { countWords, GradeWritingRequestSchema, normalizeFeedback, type WritingFeedback } from "@/lib/ai/schema";

/**
 * POST /api/ai/grade-writing — chấm bài Viết bằng AI (plan.md 11.2).
 * Bắt buộc đăng nhập (khi đã bật Supabase) + giới hạn lượt/ngày — xem lib/ai/guard.ts.
 */
export const maxDuration = 60;

export async function POST(request: Request) {
  const provider = activeProvider();
  if (!provider) return json({ error: "Chưa bật AI chấm bài trên máy chủ (thiếu AI_PROVIDER / API key)." }, 503);

  const user = await requireUser(request);
  if (user instanceof Response) return user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }
  const parsed = GradeWritingRequestSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Dữ liệu bài viết không hợp lệ.", issues: parsed.error.issues.slice(0, 5) }, 400);
  const req = parsed.data;

  const used = takeQuota(user);
  if (used instanceof Response) return used;

  const { system, user: userPrompt } = buildWritingPrompt(req);
  try {
    const result = provider === "claude" ? await gradeWithClaude(system, userPrompt) : await gradeWithGemini(system, userPrompt);
    used();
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
