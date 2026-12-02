import { describe, expect, it } from "vitest";
import { bandFor, halfRound, objectiveScore, overallScore, reachedB2, writingScore } from "@/lib/scoring/vstep";

const bands = [
  { label: "Chưa đạt bậc 3", min: 0, max: 3.5 },
  { label: "B1 (bậc 3)", min: 4, max: 5.5 },
  { label: "B2 (bậc 4)", min: 6, max: 8 },
  { label: "C1 (bậc 5)", min: 8.5, max: 10 },
];

describe("quy đổi điểm VSTEP", () => {
  it("Nghe/Đọc: tuyến tính, làm tròn 0.5", () => {
    expect(objectiveScore(35, 35)).toBe(10);
    expect(objectiveScore(28, 35)).toBe(8);
    expect(objectiveScore(21, 35)).toBe(6);
    expect(objectiveScore(0, 35)).toBe(0);
    expect(objectiveScore(5, 0)).toBe(0);
    expect(objectiveScore(26, 40)).toBe(6.5);
  });
  it("Viết: Task 2 gấp đôi Task 1", () => {
    expect(writingScore(6, 7.5)).toBe(7);
    expect(writingScore(9, 6)).toBe(7);
    expect(halfRound(6.74)).toBe(6.5);
  });
  it("điểm chung: trung bình các kỹ năng đã có, đủ 4 mới là chính thức", () => {
    expect(overallScore({ listening: 7, reading: 6.5 })).toEqual({ score: 7, counted: 2, complete: false });
    expect(overallScore({ listening: 7, reading: 6.5, writing: 6, speaking: 6 })).toEqual({ score: 6.5, counted: 4, complete: true });
    expect(overallScore({}).score).toBeNull();
  });
  it("xếp bậc & mục tiêu B2", () => {
    expect(bandFor(5.5, bands)).toBe("B1 (bậc 3)");
    expect(bandFor(6, bands)).toBe("B2 (bậc 4)");
    expect(bandFor(8.5, bands)).toBe("C1 (bậc 5)");
    expect(bandFor(3.5, bands)).toBe("Chưa đạt bậc 3");
    expect(reachedB2(6)).toBe(true);
    expect(reachedB2(5.5)).toBe(false);
  });
});
