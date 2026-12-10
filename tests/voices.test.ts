import { describe, expect, it } from "vitest";
import { voiceSrc } from "@/lib/audio/voices";

describe("voiceSrc", () => {
  it("giọng mặc định hoặc giọng lạ → giữ đường dẫn", () => {
    for (const v of [undefined, "a", "zz"]) expect(voiceSrc("audio/vstep/x.mp3", v)).toBe("audio/vstep/x.mp3");
  });
  it("giọng khác → thư mục con (cả 2 khóa)", () => {
    expect(voiceSrc("audio/vstep/x.mp3", "c")).toBe("audio/vstep/c/x.mp3");
    expect(voiceSrc("/audio/hsk4/x.mp3", "e")).toBe("/audio/hsk4/e/x.mp3");
  });
});
