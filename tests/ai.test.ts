import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildWritingPrompt } from "@/lib/ai/prompts";
import { activeProvider, AiUnavailableError, gradeWithGemini } from "@/lib/ai/providers";
import { countWords, GradeWritingRequestSchema, normalizeFeedback, type WritingFeedbackOutput } from "@/lib/ai/schema";

const sample: WritingFeedbackOutput = {
  overall: 6.3,
  criteria: [
    { key: "task", score: 7, comment: "ok" },
    { key: "organization", score: 12, comment: "ok" },
    { key: "vocabulary", score: -1, comment: "ok" },
  ],
  requiredPoints: [{ point: "A", status: "covered", comment: "" }],
  errors: [
    { quote: "I have graduated in 2020", type: "grammar", fix: "I graduated in 2020", explain: "…", theoryTag: "EN-GR-PRES-PERF" },
    { quote: "x", type: "spelling", fix: "y", explain: "…", theoryTag: "EN-FAKE" },
  ],
  strengths: [],
  improvedVersion: "",
  nextSteps: [],
};

const ok = (body: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] }), { status: 200 });

describe("normalizeFeedback()", () => {
  it("kẹp điểm 0–10 bước 0.5, đủ 4 tiêu chí, bỏ tag lý thuyết không hợp lệ", () => {
    const n = normalizeFeedback(sample, ["EN-GR-PRES-PERF"]);
    expect(n.overall).toBe(6.5);
    expect(n.criteria.map((c) => [c.key, c.score])).toEqual([
      ["task", 7],
      ["organization", 10],
      ["vocabulary", 0],
      ["grammar", 0],
    ]);
    expect(n.errors.map((e) => e.theoryTag)).toEqual(["EN-GR-PRES-PERF", null]);
  });
});

describe("buildWritingPrompt()", () => {
  it("đưa đủ đề, ý bắt buộc, giọng văn, ID lý thuyết và bài làm vào prompt", () => {
    const req = GradeWritingRequestSchema.parse({
      course: "vstep",
      kind: "letter",
      prompt: "Write to the shop.",
      requiredPoints: ["Mô tả vấn đề", "Yêu cầu hoàn tiền"],
      register: "formal",
      minWords: 120,
      theory: [{ id: "EN-WR-T1-FORMAL-REQUEST", title: "Thư trang trọng" }],
      text: "Dear Sir or Madam, …",
    });
    const { system, user } = buildWritingPrompt(req);
    expect(system).toContain("VSTEP");
    expect(user).toContain("1. Mô tả vấn đề");
    expect(user).toContain("TRANG TRỌNG");
    expect(user).toContain("tối thiểu 120 từ");
    expect(user).toContain("EN-WR-T1-FORMAL-REQUEST");
    expect(user).toContain("Dear Sir or Madam");
  });

  it("HSK dùng tiêu chí tiếng Trung & đếm chữ Hán", () => {
    const req = GradeWritingRequestSchema.parse({ course: "hsk4", kind: "short_writing", prompt: "写一段话", minChars: 80, text: "我很喜欢学习汉语。" });
    expect(buildWritingPrompt(req).system).toContain("HSK");
    expect(buildWritingPrompt(req).user).toContain("tối thiểu 80 chữ Hán");
    expect(countWords("我很喜欢学习汉语。", "hsk4")).toBe(8);
    expect(countWords("I really  like it.", "vstep")).toBe(4);
  });
});

describe("gradeWithGemini()", () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
  });
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.AI_PROVIDER;
  });

  it("model đầu quá tải (503) → tự chuyển model dự phòng", async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      return calls.length === 1 ? new Response("busy", { status: 503 }) : ok(sample);
    }) as unknown as typeof fetch;
    const r = await gradeWithGemini("sys", "user", { fetchImpl, models: ["m-busy", "m-ok"] });
    expect(r.model).toBe("m-ok");
    expect(calls[0]).toContain("m-busy");
    expect(r.output.overall).toBe(6.3);
  });

  it("JSON sai cấu trúc → thử model khác; hết model → báo AI bận", async () => {
    const fetchImpl = (async () => ok({ wrong: true })) as unknown as typeof fetch;
    await expect(gradeWithGemini("s", "u", { fetchImpl, models: ["a", "b"] })).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it("lỗi xác thực (403) → dừng ngay, không thử tiếp", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n++;
      return new Response("forbidden", { status: 403 });
    }) as unknown as typeof fetch;
    await expect(gradeWithGemini("s", "u", { fetchImpl, models: ["a", "b"] })).rejects.toThrow("HTTP 403");
    expect(n).toBe(1);
  });

  it("activeProvider theo biến môi trường", () => {
    process.env.AI_PROVIDER = "gemini";
    expect(activeProvider()).toBe("gemini");
    process.env.AI_PROVIDER = "claude"; // chưa có ANTHROPIC_API_KEY
    expect(activeProvider()).toBeNull();
  });
});
