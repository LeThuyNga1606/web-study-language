import { z } from "zod";

/**
 * Đề thi thử (F16) — content/<khóa>/mock-tests/mocks.json.
 * Nghe/Đọc: dùng trọn ngân hàng của từng phần; Viết/Nói: `pick` chọn đề thứ mấy (vòng theo số đề có sẵn).
 */
export const MockDefSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  description: z.string().min(1),
  examId: z.string().min(1),
  pick: z.record(z.string(), z.int().min(0)).default({}),
});
export type MockDef = z.infer<typeof MockDefSchema>;
