import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { WritingFeedbackOutputSchema, type WritingFeedbackOutput } from "./schema";

/**
 * Nhà cung cấp AI (chỉ chạy trên server). Chọn bằng biến môi trường AI_PROVIDER = gemini | claude | none.
 * Cùng một prompt & cùng schema kết quả → đổi nhà cung cấp không phải sửa code.
 */

export type ProviderName = "gemini" | "claude";
export type ProviderResult = { output: WritingFeedbackOutput; provider: ProviderName; model: string };

export class AiUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export function activeProvider(): ProviderName | null {
  const p = (process.env.AI_PROVIDER ?? "").toLowerCase();
  if (p === "claude" && process.env.ANTHROPIC_API_KEY) return "claude";
  if (p === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

/* --------------------------------- Gemini --------------------------------- */

/**
 * Gói miễn phí hay quá tải (503) / giới hạn lượt (429) → thử lần lượt các model dự phòng.
 * Có thể đổi danh sách bằng GEMINI_MODELS="model-a,model-b".
 */
const DEFAULT_GEMINI_MODELS = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-flash-lite-latest"];
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504]);

type FetchLike = typeof fetch;

export async function gradeWithGemini(
  system: string,
  user: string,
  opts: { fetchImpl?: FetchLike; models?: string[]; timeoutMs?: number; deadline?: number } = {},
): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiUnavailableError("Chưa cấu hình GEMINI_API_KEY");
  const fetchImpl = opts.fetchImpl ?? fetch;
  const models = opts.models ?? (process.env.GEMINI_MODELS?.split(",").map((s) => s.trim()).filter(Boolean) || DEFAULT_GEMINI_MODELS);
  const deadline = opts.deadline ?? Date.now() + 55_000; // < maxDuration của route
  const failures: string[] = [];

  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 5_000) break;
    let res: Response;
    try {
      res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(Math.min(opts.timeoutMs ?? 45_000, remaining)),
      });
    } catch (e) {
      failures.push(`${model}: ${(e as Error).name === "TimeoutError" ? "quá thời gian" : "lỗi mạng"}`);
      continue;
    }
    if (!res.ok) {
      failures.push(`${model}: HTTP ${res.status}`);
      if (RETRYABLE.has(res.status) || res.status === 404) continue; // 404: model không còn cho tài khoản mới
      throw new AiUnavailableError(`Gemini từ chối yêu cầu (HTTP ${res.status})`);
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    const parsed = WritingFeedbackOutputSchema.safeParse(safeJson(text));
    if (parsed.success) return { output: parsed.data, provider: "gemini", model };
    failures.push(`${model}: JSON không đúng cấu trúc`);
  }
  throw new AiUnavailableError(`AI đang bận, chưa chấm được (${failures.join("; ") || "hết thời gian"}). Thử lại sau ít phút.`);
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return null;
  }
}

/* --------------------------------- Claude --------------------------------- */

/** Model mặc định: Claude Opus 5.5 (đổi bằng ANTHROPIC_MODEL nếu muốn). */
const DEFAULT_CLAUDE_MODEL = "claude-opus-5-5";

export async function gradeWithClaude(system: string, user: string): Promise<ProviderResult> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AiUnavailableError("Chưa cấu hình ANTHROPIC_API_KEY");
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_CLAUDE_MODEL;
  // SDK tự thử lại lỗi 429 / 5xx / mất kết nối (maxRetries).
  const client = new Anthropic({ timeout: 55_000, maxRetries: 2 });
  try {
    const response = await client.messages.parse({
      model,
      max_tokens: 16000,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort: "high", format: zodOutputFormat(WritingFeedbackOutputSchema) },
    });
    if (response.stop_reason === "refusal") throw new AiUnavailableError("Claude từ chối chấm bài này.");
    if (!response.parsed_output) throw new AiUnavailableError("Claude trả kết quả không đúng cấu trúc.");
    return { output: response.parsed_output, provider: "claude", model };
  } catch (e) {
    if (e instanceof AiUnavailableError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new AiUnavailableError("Claude đang giới hạn lượt gọi, thử lại sau.");
    if (e instanceof Anthropic.AuthenticationError) throw new AiUnavailableError("ANTHROPIC_API_KEY không hợp lệ.");
    if (e instanceof Anthropic.APIError) throw new AiUnavailableError(`Claude lỗi ${e.status ?? ""}: ${e.message}`);
    throw e;
  }
}
