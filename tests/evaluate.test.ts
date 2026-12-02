import { describe, expect, it } from "vitest";
import { evaluateObjective } from "@/lib/exam/evaluate";
import type { MockBundle } from "@/lib/content/load";
import { QuestionSchema } from "@/schemas/question";

const sub = (id: string, answer: number, tag = "T1") => ({ id, prompt: "?", options: ["a", "b", "c"], answer, explanation: "x", theoryTags: [tag] });
const reading = QuestionSchema.parse({ id: "r1", type: "reading_passage", skill: "reading", passage: "p", questions: [sub("r1-1", 0), sub("r1-2", 1, "T2"), sub("r1-3", 2)] });
const listening = QuestionSchema.parse({
  id: "l1",
  type: "listening_group",
  skill: "listening",
  audio: "audio/vstep/l1.mp3",
  transcript: "W: hi",
  questions: [sub("l1-1", 0), sub("l1-2", 1)],
});

const bundle = {
  def: { id: "m", name: "m", description: "d", examId: "vstep", pick: {} },
  exam: {} as MockBundle["exam"],
  sections: [
    { id: "listening", name: "L", nameVi: "Nghe", minutes: 40, lockOnFinish: true, allowBack: false, parts: [{ id: "L1", name: "L1", examPart: "vstep.listening.L1", type: "listening_group", questions: [listening] }] },
    { id: "reading", name: "R", nameVi: "Đọc", minutes: 60, lockOnFinish: true, allowBack: true, parts: [{ id: "R1", name: "R1", examPart: "vstep.reading.R1", type: "reading_passage", questions: [reading] }] },
  ],
} as MockBundle;

describe("evaluateObjective()", () => {
  it("chấm Nghe/Đọc, quy đổi thang 10, đếm theo phần, ghi nhận từng câu & điểm yếu", () => {
    const answers = { l1: { "l1-1": 0, "l1-2": 1 }, r1: { "r1-1": 0, "r1-2": 0, "r1-3": 0 } }; // đọc: đúng 1/3
    const { result, calls } = evaluateObjective(bundle, answers, ["listening", "reading"]);
    expect(result.scores).toEqual({ listening: 10, reading: 3.5 });
    expect(result.parts.R1).toEqual({ correct: 1, total: 3 });
    expect(result.raw.reading).toEqual({ correct: 1, total: 3 });
    expect(result.weakTags).toEqual([
      ["T2", 1],
      ["T1", 1],
    ]);
    expect(calls).toHaveLength(5);
    expect(calls.filter((c) => !c.correct).map((c) => c.questionId)).toEqual(["r1-2", "r1-3"]);
  });

  it("chỉ chấm các phần được chọn; câu bỏ trống tính sai", () => {
    const { result } = evaluateObjective(bundle, {}, ["reading"]);
    expect(Object.keys(result.scores)).toEqual(["reading"]);
    expect(result.scores.reading).toBe(0);
    expect(result.raw.listening).toBeUndefined();
  });
});
