import { describe, expect, it } from "vitest";
import { pickVoice } from "@/lib/speech/speak";

describe("pickVoice()", () => {
  const voices = [{ lang: "vi-VN" }, { lang: "en_US" }, { lang: "zh-CN" }];
  it("ưu tiên đúng vùng, không có thì lấy giọng cùng ngôn ngữ", () => {
    expect(pickVoice(voices, "zh-CN")?.lang).toBe("zh-CN");
    expect(pickVoice(voices, "en-GB")?.lang).toBe("en_US");
    expect(pickVoice([...voices, { lang: "en-GB" }], "en-GB")?.lang).toBe("en-GB");
  });
  it("không có ngôn ngữ đó → để trình duyệt tự chọn", () => {
    expect(pickVoice([{ lang: "vi-VN" }], "en-GB")).toBeUndefined();
  });
});
