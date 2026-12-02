import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { Question } from "../src/schemas/question";
import { answerCorrectly } from "./helpers";

const bank = (part: string): Question[] =>
  JSON.parse(readFileSync(path.join(process.cwd(), "content/vstep-b2/question-bank/vstep", `${part}.json`), "utf8"));

const feedback = (overall: number) => ({
  errors: [],
  requiredPoints: [],
  strengths: ["ok"],
  criteria: [
    { key: "task", score: overall, comment: "" },
    { key: "organization", score: overall, comment: "" },
    { key: "vocabulary", score: overall, comment: "" },
    { key: "grammar", score: overall, comment: "" },
  ],
  overall,
  improvedVersion: "",
  nextSteps: [],
  provider: "gemini",
  model: "test",
  gradedAt: new Date().toISOString(),
  wordCount: 150,
});

async function start(page: Page, opts: { mode: "exam" | "relaxed"; only: string[] }) {
  await page.goto("/vstep/mock/mock-01");
  await page.getByRole("radio", { name: new RegExp(opts.mode === "exam" ? "Thi thật" : "Đề tổng hợp") }).check();
  for (const id of ["Nghe", "Đọc", "Viết", "Nói"]) {
    const box = page.getByRole("checkbox", { name: new RegExp(`^${id}`) });
    if ((await box.isChecked()) !== opts.only.includes(id)) await box.setChecked(opts.only.includes(id));
  }
  await page.getByRole("button", { name: /Bắt đầu (thi|luyện)/ }).click();
}

test("danh sách thi thử: có đề, kiểm tra đầu vào và cấu trúc đề thật", async ({ page }) => {
  await page.goto("/vstep/mock");
  await expect(page.getByRole("link", { name: /Đề thi thử VSTEP số 1/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Biết trình độ hiện tại/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Cấu trúc đề thi thật/ })).toBeVisible();
});

test("đề tổng hợp (luyện): làm đúng hết phần Đọc → nộp → báo cáo 40/40, xem được lời giải", async ({ page }) => {
  await start(page, { mode: "relaxed", only: ["Đọc"] });
  await page.getByRole("button", { name: /Bắt đầu phần Đọc/ }).click();
  const parts = bank("R1").concat(bank("R2"), bank("R3"), bank("R4"));
  for (const [i, q] of parts.entries()) {
    await page.getByRole("tab", { name: new RegExp(`Passage ${i + 1}`) }).click();
    await answerCorrectly(page.locator("article").first(), q);
  }
  await expect(page.getByText("Đã trả lời hết các câu.")).toBeVisible();
  await page.getByRole("button", { name: /Nộp phần Đọc/ }).click();
  await expect(page.getByText("40/40 câu")).toBeVisible();
  await expect(page.getByText(/Tạm tính từ 1\/4 kỹ năng/)).toBeVisible();
  await page.getByRole("button", { name: /Xem lời giải từng câu/ }).click();
  await expect(page.getByText("Giải thích:").first()).toBeVisible();
});

test("thi thật: đồng hồ chạy, làm dở rồi tải lại trang vẫn giữ đáp án và đồng hồ, nộp phần → báo cáo", async ({ page }) => {
  await start(page, { mode: "exam", only: ["Đọc"] });
  await expect(page.getByText(/KHÔNG quay lại/)).toBeVisible();
  await page.getByRole("button", { name: /Bắt đầu phần Đọc/ }).click();
  await expect(page.locator("header .font-mono")).toBeVisible(); // đồng hồ đếm ngược

  // Trả lời một câu, giả lập rời tab, đợi tự lưu rồi tải lại trang
  await page.locator("article").first().getByRole("radiogroup").first().getByRole("radio").nth(1).click();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });
  await page.waitForTimeout(2200);
  await page.reload();
  await expect(page.locator("header .font-mono")).toBeVisible();
  await expect(page.locator("article").first().getByRole("radiogroup").first().getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Nộp phần Đọc/ }).click();
  await expect(page.getByText(/Số lần rời tab khi thi/)).toBeVisible();
  await expect(page.getByText(/Thi thật/).first()).toBeVisible();
});

test("phần Viết: viết 2 bài → nộp → chấm AI (giả lập) → điểm Viết tính Task 2 gấp đôi", async ({ page }) => {
  let n = 0;
  await page.route("**/api/ai/grade-writing", (route) => route.fulfill({ json: { feedback: feedback(n++ === 0 ? 6 : 7.5) } }));
  await start(page, { mode: "relaxed", only: ["Viết"] });
  await page.getByRole("button", { name: /Bắt đầu phần Viết/ }).click();
  await page.getByLabel("Bài viết").fill("Dear Sir, ".repeat(40));
  await page.getByRole("tab", { name: /Task 2/ }).click();
  await page.getByLabel("Bài viết").fill("Moreover, students ".repeat(60));
  await page.getByRole("button", { name: /Nộp phần Viết/ }).click();
  await page.getByRole("button", { name: /Chấm 2 bài Viết bằng AI/ }).click();
  await expect(page.getByText("Task 1")).toBeVisible();
  // (6×1 + 7.5×2)/3 = 7
  await expect(page.getByText("7", { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Tạm tính từ 1\/4 kỹ năng/)).toBeVisible();
});

test("phần Nói: có thể bỏ qua nếu chưa sẵn sàng micro", async ({ page }) => {
  await start(page, { mode: "relaxed", only: ["Nói"] });
  await page.getByRole("button", { name: /Bắt đầu phần Nói/ }).first().click();
  await expect(page.getByText(/lượt nói/)).toBeVisible();
  await page.getByRole("button", { name: /Bỏ qua phần Nói/ }).click();
  await expect(page.getByText("Bạn đã bỏ qua phần Nói.")).toBeVisible();
});

test("kiểm tra đầu vào: làm đúng hết → báo cáo, gợi ý bài đã vững, đánh dấu hoàn thành mở khóa bài sau", async ({ page }) => {
  await page.goto("/vstep/mock/placement");
  await page.getByRole("button", { name: /Bắt đầu kiểm tra/ }).click();

  // Ngữ pháp & từ vựng — đọc đáp án từ nội dung (cùng cách chọn câu với máy chủ)
  const root = path.join(process.cwd(), "content/vstep-b2");
  const order: string[] = (JSON.parse(readFileSync(path.join(root, "course.json"), "utf8")).lessons as { id: string; order: number }[]).sort((a, b) => a.order - b.order).map((l) => l.id);
  const withContent = order.filter((id) => existsSync(path.join(root, "lessons", id, "exercises.json")));
  const perLesson = Math.min(6, Math.max(1, Math.floor(30 / withContent.length))); // cùng quy tắc với placementPerLesson()
  const picked = withContent.flatMap((id) => {
    const qs: Question[] = JSON.parse(readFileSync(path.join(root, "lessons", id, "exercises.json"), "utf8"));
    return qs
      .filter((q) => (q.type === "single_choice" || q.type === "fill_blank" || q.type === "word_bank_fill") && q.difficulty <= 3 && (q.skill === "grammar" || q.skill === "vocabulary"))
      .slice(0, perLesson);
  });
  await page.getByRole("button", { name: /Bắt đầu phần Ngữ pháp/ }).click();
  const cards = page.locator("article");
  await expect(cards).toHaveCount(picked.length);
  for (const [i, q] of picked.entries()) await answerCorrectly(cards.nth(i), q);
  await page.getByRole("button", { name: /Nộp phần Ngữ pháp/ }).click();

  // Đọc
  await page.getByRole("button", { name: /Bắt đầu phần Đọc/ }).click();
  await answerCorrectly(page.locator("article").first(), bank("R1")[0]);
  await page.getByRole("button", { name: /Nộp phần Đọc/ }).click();

  // Nghe (chế độ nhẹ: chuyển nhóm bằng nút)
  await page.getByRole("button", { name: /Bắt đầu phần Nghe/ }).click();
  const groups = [...bank("L1").slice(0, 4), ...bank("L2").slice(0, 1)];
  for (const [i, q] of groups.entries()) {
    if (q.type !== "listening_group") continue;
    for (const [k, s] of q.questions.entries()) await page.locator("[role=radiogroup]").nth(k).getByRole("radio").nth(s.answer).click();
    await page.getByRole("button", { name: i + 1 < groups.length ? /Nhóm sau/ : /Nộp phần Nghe/ }).click();
  }

  await expect(page.getByText("Gợi ý lộ trình")).toBeVisible();
  await expect(page.getByText(/Đã vững \(100%\)/).first()).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /Đánh dấu \d+ bài đã vững là hoàn thành/ }).click();
  await page.goto("/vstep/learn/u02-education");
  await expect(page.getByText("Bài này chưa mở")).toHaveCount(0);
});
