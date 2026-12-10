import { describe, expect, it } from "vitest";
import { hanziRuns } from "@/lib/phonetics/hanzi";
import { sentenceIpa, wordIpa } from "@/lib/phonetics/ipa";

describe("IPA câu tiếng Anh", () => {
  it("đặt trọng âm đúng âm tiết", () => {
    expect(wordIpa("about")).toBe("əˈbaʊt");
    expect(wordIpa("student")).toBe("ˈstudənt");
    expect(wordIpa("cat")).toBe("kæt");
  });
  it("câu thuần tiếng Anh, bỏ qua ký hiệu định dạng", () => {
    expect(sentenceIpa("I **like** the cat.")).toBe("/aɪ laɪk ðə kæt/");
  });
  it("lẫn tiếng Việt hoặc công thức → không hiện", () => {
    for (const s of ["S + V-ing", "I like it (tôi thích)", "He go → He goes"]) expect(sentenceIpa(s)).toBeNull();
  });
});

describe("tách chữ Hán", () => {
  it("chú pinyin cho chữ Hán, giữ nguyên phần khác", () => {
    expect(hanziRuns("dùng 因为 và").map((r) => [r.text, r.annotate])).toEqual([
      ["dùng ", false],
      ["因为", true],
      [" và", false],
    ]);
  });
  it("đã ghi sẵn pinyin trong ngoặc → không chú", () => {
    expect(hanziRuns("啊 (á)？")[0]).toEqual({ text: "啊", annotate: false });
  });
});
