import { describe, expect, it } from "vitest";
import { QuestionSchema } from "@/schemas/question";
import { grade, isAnswered, normalizeTyped, percent, type GradableQuestion } from "@/lib/grading/objective";

const base = { difficulty: 3, skill: "grammar", explanation: "x", theoryTags: ["EN-GR-X"] };
const q = (data: object) => QuestionSchema.parse({ ...base, ...data }) as GradableQuestion;

describe("grade()", () => {
  it("single_choice", () => {
    const sc = q({ id: "a", type: "single_choice", prompt: "p", options: ["x", "y"], answer: 1 });
    expect(grade(sc, 1).correct).toBe(true);
    expect(grade(sc, 0).correct).toBe(false);
    expect(grade(sc, undefined).score).toBe(0);
  });

  it("multi_choice: phải chọn đúng & đủ, không phụ thuộc thứ tự", () => {
    const mc = q({ id: "b", type: "multi_choice", prompt: "p", options: ["a", "b", "c"], answers: [0, 2] });
    expect(grade(mc, [2, 0]).correct).toBe(true);
    expect(grade(mc, [0]).correct).toBe(false);
    expect(grade(mc, [0, 1, 2]).correct).toBe(false);
  });

  it("true_false", () => {
    const tf = q({ id: "c", type: "true_false", statement: "s", answer: false });
    expect(grade(tf, false).correct).toBe(true);
    expect(grade(tf, true).correct).toBe(false);
  });

  it("fill_blank: bỏ qua hoa/thường, khoảng trắng, dấu nháy cong, dấu chấm cuối", () => {
    const fb = q({ id: "d", type: "fill_blank", prompt: "I ___ here.", accepted: ["have lived", "'ve lived"] });
    expect(grade(fb, "  Have   lived ").correct).toBe(true);
    expect(grade(fb, "’ve lived.").correct).toBe(true);
    expect(grade(fb, "lived").correct).toBe(false);
    expect(grade(fb, "").correct).toBe(false);
  });

  it("fill_blank tiếng Trung: bỏ qua khoảng trắng và dấu câu", () => {
    const fb = q({ id: "e", type: "fill_blank", prompt: "他___聪明。", accepted: ["不但"] });
    expect(grade(fb, " 不但 ").correct).toBe(true);
    expect(grade(fb, "不仅").correct).toBe(false);
  });

  it("reorder: chấp nhận mọi thứ tự hợp lệ", () => {
    const ro = q({
      id: "f",
      type: "reorder",
      tokens: ["我", "昨天", "去了", "北京"],
      accepted: [
        ["我", "昨天", "去了", "北京"],
        ["昨天", "我", "去了", "北京"],
      ],
    });
    expect(grade(ro, ["昨天", "我", "去了", "北京"]).correct).toBe(true);
    expect(grade(ro, ["我", "去了", "北京", "昨天"]).correct).toBe(false);
    expect(grade(ro, ["我", "昨天"]).correct).toBe(false);
  });

  it("reading_passage: chấm từng câu con, điểm tối đa = số câu con", () => {
    const rp = q({
      id: "g",
      type: "reading_passage",
      skill: "reading",
      passage: "text",
      questions: [
        { id: "g-1", prompt: "1?", options: ["a", "b"], answer: 0, explanation: "x", theoryTags: ["T"] },
        { id: "g-2", prompt: "2?", options: ["a", "b"], answer: 1, explanation: "x", theoryTags: ["T"] },
      ],
    });
    const r = grade(rp, { "g-1": 0, "g-2": 0 });
    expect(r).toMatchObject({ score: 1, max: 2, correct: false, parts: { "g-1": true, "g-2": false } });
  });

  it("passage_sentence_fill: chấm từng chỗ trống", () => {
    const ps = q({ id: "h", type: "passage_sentence_fill", passage: "A [1] B [2]", options: ["x", "y", "z"], answers: [2, 0] });
    expect(grade(ps, [2, 0])).toMatchObject({ score: 2, max: 2, correct: true });
    expect(grade(ps, [2, 1])).toMatchObject({ score: 1, max: 2, correct: false });
  });
});

describe("isAnswered()", () => {
  it("reorder phải xếp đủ token", () => {
    const ro = q({ id: "i", type: "reorder", tokens: ["a", "b"], accepted: [["a", "b"]] });
    expect(isAnswered(ro, ["a"])).toBe(false);
    expect(isAnswered(ro, ["b", "a"])).toBe(true);
  });
  it("passage_sentence_fill phải điền đủ chỗ trống", () => {
    const ps = q({ id: "j", type: "passage_sentence_fill", passage: "[1] [2]", options: ["x", "y"], answers: [0, 1] });
    expect(isAnswered(ps, [0, -1])).toBe(false);
    expect(isAnswered(ps, [0, 1])).toBe(true);
  });
});

describe("schema", () => {
  it("bắt đáp án vượt số phương án", () => {
    expect(() => q({ id: "k", type: "single_choice", prompt: "p", options: ["a", "b"], answer: 3 })).toThrow();
  });
  it("bắt reorder có thứ tự không dùng đúng token", () => {
    expect(() => q({ id: "l", type: "reorder", tokens: ["a", "b"], accepted: [["a", "c"]] })).toThrow();
  });
  it("bắt passage thiếu chỗ trống", () => {
    expect(() => q({ id: "m", type: "passage_sentence_fill", passage: "[1]", options: ["x", "y"], answers: [0, 1] })).toThrow();
  });
});

describe("tiện ích", () => {
  it("normalizeTyped", () => expect(normalizeTyped("  It’s  OK. ")).toBe("it's ok"));
  it("percent", () => {
    expect(percent(7, 10)).toBe(70);
    expect(percent(0, 0)).toBe(0);
  });
});

describe("listening_group", () => {
  it("chấm từng câu con như bài đọc", () => {
    const lg = q({
      id: "lg",
      type: "listening_group",
      skill: "listening",
      audio: "audio/vstep/lg.mp3",
      transcript: "W: Hello.",
      plays: 1,
      questions: [
        { id: "lg-1", prompt: "1?", options: ["a", "b"], answer: 1, explanation: "x", theoryTags: ["T"] },
        { id: "lg-2", prompt: "2?", options: ["a", "b"], answer: 0, explanation: "x", theoryTags: ["T"] },
      ],
    });
    expect(grade(lg, { "lg-1": 1, "lg-2": 1 })).toMatchObject({ score: 1, max: 2, correct: false });
    expect(isAnswered(lg, { "lg-1": 1 })).toBe(false);
  });
});
