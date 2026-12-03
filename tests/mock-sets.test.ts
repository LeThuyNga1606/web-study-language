import { describe, expect, it } from "vitest";
import { pickSet } from "@/lib/content/load";

const group = (id: string, n: number) => ({ id, questions: Array.from({ length: n }) });

describe("pickSet() — chia ngân hàng Nghe/Đọc thành các bộ đề", () => {
  const bank = [group("a", 4), group("b", 4), group("c", 4), group("d", 4), group("e", 4), group("f", 4)];

  it("lấy đúng bộ theo chỉ số, đủ số câu", () => {
    expect(pickSet(bank, 12, 0).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(pickSet(bank, 12, 1).map((x) => x.id)).toEqual(["d", "e", "f"]);
  });

  it("vòng lại khi vượt số bộ; câu đơn tính là 1", () => {
    expect(pickSet(bank, 12, 2).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(pickSet([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }], 2, 1)).toEqual([{ id: 3 }, { id: 4 }]);
  });

  it("chưa đủ một bộ thì dùng tất cả", () => {
    expect(pickSet(bank.slice(0, 2), 12, 0)).toHaveLength(2);
  });
});
