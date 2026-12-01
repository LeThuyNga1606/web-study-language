import { describe, expect, it } from "vitest";
import { compareToTarget } from "@/lib/speech/browser-stt";
import { buildSpeakingPrompt, GradeSpeakingMetaSchema, normalizeShadow, normalizeSpeaking, type SpeakingFeedbackOutput } from "@/lib/ai/speaking";
import { segmentsFor } from "@/components/speaking/speaking-session";
import { QuestionSchema } from "@/schemas/question";

describe("compareToTarget() — so câu nói với câu mẫu", () => {
  it("tiếng Anh: bỏ dấu câu/hoa thường, đánh dấu từ thiếu", () => {
    const r = compareToTarget("I really look up to my older sister.", "i really look to my sister", "en");
    expect(r.words.map((w) => w.ok)).toEqual([true, true, true, false, true, true, false, true]);
    expect(r.score).toBe(75);
  });
  it("tiếng Trung: so từng chữ Hán", () => {
    const r = compareToTarget("他不但聪明，而且很努力。", "他不但聪明而且努力", "zh");
    expect(r.words.filter((w) => !w.ok).map((w) => w.text)).toEqual(["很"]);
    expect(r.score).toBe(90);
  });
  it("không nói gì → 0%", () => {
    expect(compareToTarget("Hello world", "", "en").score).toBe(0);
  });
});

const task = (examPart: string, extra: object) =>
  QuestionSchema.parse({ id: "t", type: "open_speaking", skill: "speaking", examPart, prompt: "Situation: X.", speakSeconds: 150, ...extra }) as Extract<
    ReturnType<typeof QuestionSchema.parse>,
    { type: "open_speaking" }
  >;

describe("segmentsFor() — chia lượt nói như phòng thi", () => {
  it("Part 1: mỗi câu hỏi một lượt, lượt đầu đọc kèm lời giới thiệu chủ đề", () => {
    const s = segmentsFor(task("vstep.speaking.S1", { prompt: "Let's talk about food.", cues: ["Q1?", "Q2?", "Q3?"] }));
    expect(s).toHaveLength(3);
    expect(s[0].say).toBe("Let's talk about food. Q1?");
    expect(s[1]).toMatchObject({ say: "Q2?", prep: 0, seconds: 45 });
  });
  it("Part 2: 1 lượt, có 1 phút chuẩn bị, không đọc nhãn 'Situation:'", () => {
    const s = segmentsFor(task("vstep.speaking.S2", { cues: ["a", "b", "c"], prepSeconds: 60 }));
    expect(s).toHaveLength(1);
    expect(s[0].say.startsWith("X.")).toBe(true);
    expect(s[0]).toMatchObject({ prep: 60, seconds: 150 });
  });
  it("Part 3: bài nói chính + các câu hỏi mở rộng", () => {
    const s = segmentsFor(task("vstep.speaking.S3", { prompt: "Topic.", prepSeconds: 60, speakSeconds: 180, followUps: ["F1?", "F2?"] }));
    expect(s.map((x) => x.seconds)).toEqual([180, 40, 40]);
  });
});

describe("chấm bài Nói", () => {
  it("normalizeSpeaking: đủ 5 tiêu chí, kẹp điểm, bỏ tag lạ", () => {
    const out: SpeakingFeedbackOutput = {
      segments: [],
      errors: [{ quote: "a", type: "grammar", fix: "b", explain: "c", theoryTag: "FAKE" }],
      pronunciation: [],
      strengths: [],
      criteria: [{ key: "fluency", score: 6.7, comment: "" }],
      overall: 11,
      improvedAnswer: "",
      nextSteps: [],
    };
    const n = normalizeSpeaking(out, []);
    expect(n.overall).toBe(10);
    expect(n.criteria).toHaveLength(5);
    expect(n.criteria.find((c) => c.key === "fluency")!.score).toBe(6.5);
    expect(n.errors[0].theoryTag).toBeNull();
    expect(normalizeShadow({ transcript: "", words: [], tips: [], accuracy: 140 }).accuracy).toBe(100);
  });
  it("prompt: chế độ trả lời đề & shadowing", () => {
    const ans = buildSpeakingPrompt(GradeSpeakingMetaSchema.parse({ course: "vstep", mode: "answer", partLabel: "VSTEP Part 2", prompt: "P", cues: ["a"], questions: ["Q1", "Q2"] }));
    expect(ans.system).toContain("VSTEP Speaking");
    expect(ans.intro).toContain("Có 2 file ghi âm");
    expect(ans.segmentLabel(1)).toContain("Q2");
    const sh = buildSpeakingPrompt(GradeSpeakingMetaSchema.parse({ course: "hsk4", mode: "shadow", targetText: "你好", questions: ["x"] }));
    expect(sh.intro).toContain("你好");
    expect(sh.system).toContain("CÂU MẪU");
  });
});
