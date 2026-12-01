import { json, requireUser, takeQuota } from "@/lib/ai/guard";
import { AiUnavailableError, audioModels, geminiJson, type GeminiPart } from "@/lib/ai/providers";
import {
  buildSpeakingPrompt,
  GradeSpeakingMetaSchema,
  normalizeShadow,
  normalizeSpeaking,
  ShadowFeedbackOutputSchema,
  SpeakingFeedbackOutputSchema,
  type ShadowFeedback,
  type SpeakingFeedback,
} from "@/lib/ai/speaking";

/**
 * POST /api/ai/grade-speaking — chấm bài Nói (multipart/form-data):
 *   meta    = JSON (GradeSpeakingMetaSchema)
 *   audio_0, audio_1, … = file ghi âm (webm/ogg/mp4/mp3/wav), mỗi file một câu hỏi
 * Chỉ Gemini nghe được audio → dùng GEMINI_API_KEY bất kể AI_PROVIDER.
 */
export const maxDuration = 60;

const MAX_TOTAL_BYTES = 4 * 1024 * 1024; // giới hạn body của Vercel ~4.5MB
const AUDIO_TYPES = /^audio\/(webm|ogg|mp4|mpeg|mp3|wav|x-wav|aac|x-m4a|m4a)/;

export async function POST(request: Request) {
  if (!process.env.GEMINI_API_KEY) return json({ error: "Chưa cấu hình GEMINI_API_KEY trên máy chủ (cần cho chấm bài Nói)." }, 503);

  const user = await requireUser(request);
  if (user instanceof Response) return user;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Dữ liệu gửi lên không hợp lệ (cần multipart/form-data)." }, 400);
  }
  let rawMeta: unknown = null;
  try {
    rawMeta = JSON.parse(String(form.get("meta") ?? "null"));
  } catch {
    /* để schema báo lỗi */
  }
  const meta = GradeSpeakingMetaSchema.safeParse(rawMeta);
  if (!meta.success) return json({ error: "Thông tin bài nói không hợp lệ.", issues: meta.error.issues.slice(0, 5) }, 400);
  const m = meta.data;
  if (m.mode === "shadow" && !m.targetText) return json({ error: "Thiếu câu mẫu để so sánh." }, 400);

  const files: File[] = [];
  for (let i = 0; i < m.questions.length; i++) {
    const f = form.get(`audio_${i}`);
    if (!(f instanceof File) || f.size === 0) return json({ error: `Thiếu file ghi âm cho câu ${i + 1}.` }, 400);
    files.push(f);
  }
  const total = files.reduce((n, f) => n + f.size, 0);
  if (total > MAX_TOTAL_BYTES) return json({ error: "Bản ghi quá dài (tối đa khoảng 4MB). Hãy nói ngắn hơn hoặc chia nhỏ." }, 413);

  const used = takeQuota(user);
  if (used instanceof Response) return used;

  const { system, intro, segmentLabel } = buildSpeakingPrompt(m);
  const parts: GeminiPart[] = [{ text: intro }];
  for (const [i, f] of files.entries()) {
    const mimeType = (f.type || "audio/webm").split(";")[0];
    if (!AUDIO_TYPES.test(mimeType)) return json({ error: `Định dạng audio không hỗ trợ: ${mimeType}` }, 415);
    parts.push({ text: segmentLabel(i) });
    parts.push({ inlineData: { mimeType, data: Buffer.from(await f.arrayBuffer()).toString("base64") } });
  }

  try {
    const gradedAt = new Date().toISOString();
    if (m.mode === "shadow") {
      const r = await geminiJson({ system, parts, schema: ShadowFeedbackOutputSchema, models: audioModels(), timeoutMs: 25_000 });
      used();
      const feedback: ShadowFeedback = { ...normalizeShadow(r.output), model: r.model, gradedAt };
      return json({ feedback });
    }
    const r = await geminiJson({ system, parts, schema: SpeakingFeedbackOutputSchema, models: audioModels(), timeoutMs: 30_000 });
    used();
    const durationSec = Number(form.get("durationSec") ?? 0) || 0;
    const feedback: SpeakingFeedback = {
      ...normalizeSpeaking(
        r.output,
        m.theory.map((t) => t.id),
      ),
      model: r.model,
      gradedAt,
      durationSec,
    };
    return json({ feedback });
  } catch (e) {
    if (e instanceof AiUnavailableError) return json({ error: e.message }, 503);
    console.error("grade-speaking failed", e);
    return json({ error: "Lỗi không mong đợi khi chấm bài nói." }, 500);
  }
}
