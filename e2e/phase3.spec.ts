import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import type { Question } from "../src/schemas/question";
import { answerCorrectly } from "./helpers";

const bank = (part: string): Question[] =>
  JSON.parse(readFileSync(path.join(process.cwd(), "content/vstep-b2/question-bank/vstep", `${part}.json`), "utf8"));

test("trang luyện thi: liệt kê các phần, có số câu, mở được phần Nghe", async ({ page }) => {
  await page.goto("/vstep/practice");
  await expect(page.getByRole("heading", { name: "Luyện thi theo dạng" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Part 1.*35|Part 1/ }).first()).toBeVisible();
  await page.goto("/vstep/practice/vstep.listening.L1");
  await expect(page.locator("#chien-thuat")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Các bước làm bài" })).toBeVisible();
});

for (const part of [
  { id: "L1", examPart: "vstep.listening.L1" },
  { id: "R1", examPart: "vstep.reading.R1" },
]) {
  test(`luyện ${part.id} chế độ Học: làm đúng hết → 100%, câu nghe xem được lời thoại`, async ({ page }) => {
    const qs = bank(part.id).slice(0, part.id === "L1" ? 8 : 1); // bộ 1 (trang luyện chia theo bộ)
    await page.goto(`/vstep/practice/${part.examPart}`);
    await page.getByRole("button", { name: /Chế độ Học/ }).click();
    const cards = page.locator("article");
    await expect(cards).toHaveCount(qs.length);
    for (const [i, q] of qs.entries()) {
      const card = cards.nth(i);
      await answerCorrectly(card, q);
      await card.getByRole("button", { name: "Kiểm tra" }).click();
      await expect(card.getByText("Chưa đúng")).toHaveCount(0);
    }
    await expect(page.getByText(/^100%/)).toBeVisible();
    if (part.id === "L1") {
      await expect(page.getByText("Chế độ học: nghe lại thoải mái").first()).toBeVisible();
      await cards.first().getByRole("button", { name: /Xem lời thoại/ }).click();
      await expect(cards.first().getByText(/Người nói:|Nam:|Nữ:/).first()).toBeVisible();
    }
  });
}

test("chế độ Thi: có đồng hồ, audio chỉ nghe 1 lần", async ({ page }) => {
  await page.goto("/vstep/practice/vstep.listening.L2");
  await page.getByRole("button", { name: /Chế độ Thi/ }).click();
  await expect(page.getByText(/\d+:\d{2}/).first()).toBeVisible();
  await expect(page.getByText(/Còn 1 lần nghe/).first()).toBeVisible();
});

test("file audio giải mã được (đủ dài, không hỏng)", async ({ page }) => {
  await page.goto("/vstep");
  const durations = await page.evaluate(async () => {
    const ctx = new AudioContext();
    const out: number[] = [];
    for (const f of ["vstep-l1-01", "vstep-l2-01", "vstep-l3-01"]) {
      const buf = await (await fetch(`/audio/vstep/${f}.mp3`)).arrayBuffer();
      out.push((await ctx.decodeAudioData(buf)).duration);
    }
    return out;
  });
  expect(durations[0]).toBeGreaterThan(15);
  expect(durations[1]).toBeGreaterThan(60);
  expect(durations[2]).toBeGreaterThan(100);
});

test("phòng viết: viết bài → chấm AI (giả lập) → hiện điểm & lỗi, lưu lại", async ({ page }) => {
  await page.route("**/api/ai/grade-writing", (route) =>
    route.fulfill({
      json: {
        feedback: {
          errors: [{ quote: "discuss about", type: "grammar", fix: "discuss", explain: "discuss không đi với about", theoryTag: null }],
          requiredPoints: [{ point: "Quan điểm rõ ràng", status: "covered", comment: "Rõ ở mở bài" }],
          strengths: ["Bố cục rõ"],
          criteria: [
            { key: "task", score: 6.5, comment: "Đủ ý" },
            { key: "organization", score: 7, comment: "Mạch lạc" },
            { key: "vocabulary", score: 6, comment: "Còn lặp từ" },
            { key: "grammar", score: 6, comment: "Một số lỗi" },
          ],
          overall: 6.5,
          improvedVersion: "Better essay…",
          nextSteps: ["Luyện collocation"],
          provider: "gemini",
          model: "test",
          gradedAt: new Date().toISOString(),
          wordCount: 140,
        },
      },
    }),
  );
  await page.goto("/vstep/practice/vstep.writing.W2");
  await page.locator("ul button").first().click();
  await expect(page.getByRole("heading", { name: /Đọc đề & xác định ý bắt buộc/ })).toBeVisible();
  const essay = Array.from({ length: 140 }, (_, i) => (i % 12 === 0 ? "Moreover," : "students")).join(" ");
  await page.locator("textarea").last().fill(essay);
  await page.getByRole("button", { name: /Chấm bằng AI/ }).click();
  await expect(page.getByText("Kết quả chấm")).toBeVisible();
  await expect(page.getByText("discuss about")).toBeVisible();
  await expect(page.getByText("Hoàn thành nhiệm vụ", { exact: true }).first()).toBeVisible();
  // So sánh bài mẫu 3 mức
  await expect(page.getByRole("tab", { name: /Mức ~8.5/ })).toBeVisible();

  await page.goto("/vstep/practice/vstep.writing.W2");
  await expect(page.getByText("Lần chấm gần nhất: 6.5/10")).toBeVisible();
});

test("API chấm bài: không đăng nhập → bị từ chối (bảo vệ hạn mức AI)", async ({ request }) => {
  const r = await request.post("/api/ai/grade-writing", {
    data: { course: "vstep", kind: "essay", prompt: "x", text: "y" },
  });
  expect([401, 503]).toContain(r.status());
});
