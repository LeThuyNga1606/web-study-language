import { describe, expect, it } from "vitest";
import { prerequisites } from "@/lib/lesson-lock";

const L = [
  { id: "u01", kind: "unit" },
  { id: "s1", kind: "strategy" },
  { id: "u02", kind: "unit" },
  { id: "s2", kind: "strategy" },
  { id: "u03", kind: "unit" },
];

describe("prerequisites()", () => {
  it("bài thường cần các bài thường đứng trước, bỏ qua bài chiến thuật", () => {
    expect(prerequisites(L, "u03").map((l) => l.id)).toEqual(["u01", "u02"]);
    expect(prerequisites(L, "u01")).toEqual([]);
  });
  it("bài nền tảng không chặn bài khác", () => {
    expect(prerequisites([{ id: "l00", kind: "foundation" }, ...L], "u01")).toEqual([]);
  });
  it("bài chiến thuật luôn mở", () => {
    expect(prerequisites(L, "s2")).toEqual([]);
  });
});
