import { describe, expect, it } from "vitest";
import { stripMarkup } from "@/components/rich-text";

describe("stripMarkup()", () => {
  it("bỏ ký hiệu đậm/nghiêng, giữ chữ", () => {
    expect(stripMarkup("Câu nào thể hiện sự **bực mình** của _người nói_?")).toBe("Câu nào thể hiện sự bực mình của người nói?");
  });
  it("không đụng tới chỗ trống ___ và dấu gạch dưới trong từ", () => {
    expect(stripMarkup("I ___ to school. snake_case")).toBe("I ___ to school. snake_case");
  });
  it("nghiêng cạnh chữ tiếng Việt có dấu", () => {
    expect(stripMarkup("dùng _have been_ để")).toBe("dùng have been để");
  });
});

describe("định dạng lồng nhau", () => {
  it("_nghiêng có **đậm** bên trong_", () => {
    expect(stripMarkup("x: _I **have passed** my test!_")).toBe("x: I have passed my test!");
  });
});
