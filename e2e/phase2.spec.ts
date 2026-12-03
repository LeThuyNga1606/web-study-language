import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { answerCorrectly, loadExercises } from "./helpers";

test("flashcard: học xong lý thuyết → từ vựng thành thẻ → ôn & đánh giá", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships");
  await page.getByRole("button", { name: /Đã học xong lý thuyết/ }).click();
  await expect(page).toHaveURL(/\/exercises$/);

  await page.goto("/vstep/review");
  await expect(page.getByText("Từ vựng", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Hiện đáp án/ }).click();
  await page.getByRole("button", { name: /^Được/ }).click();
  await expect(page.getByText("Đã ôn hôm nay").locator("..").getByText("1", { exact: true })).toBeVisible();

  // Trang Từ vựng thấy thẻ đã thêm
  await page.goto("/vstep/vocab");
  await expect(page.getByText("Chờ học").first()).toBeVisible();
});

test("sổ lỗi sai: làm sai → có trong sổ → luyện lại đúng 2 lần → đã khắc phục", async ({ page }) => {
  const qs = loadExercises("vstep-b2", "u01-relationships");
  const idx = qs.findIndex((q) => q.type === "single_choice");
  const q = qs[idx];
  if (q.type !== "single_choice") throw new Error("thiếu câu single_choice");

  await page.goto("/vstep/learn/u01-relationships/exercises");
  await page.getByRole("button", { name: /Chấm từng câu/ }).click();
  const card = page.locator("article").nth(idx);
  await card.getByRole("radio").nth((q.answer + 1) % q.options.length).click();
  await card.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(card.getByText("Chưa đúng")).toBeVisible();

  await page.goto("/vstep/mistakes");
  await expect(page.getByText("Chưa khắc phục").first()).toBeVisible();
  const item = page.locator("li", { hasText: "Sai 1 lần" }).first();
  await expect(item).toBeVisible();

  for (let i = 0; i < 2; i++) {
    await item.getByRole("button", { name: "Làm lại" }).click();
    const session = page.locator("section", { hasText: "Làm lại câu này" });
    const qc = session.locator("article").first();
    await answerCorrectly(qc, q);
    await qc.getByRole("button", { name: "Kiểm tra" }).click();
    await expect(qc.getByText("Chính xác!")).toBeVisible();
    await session.getByRole("button", { name: "Đóng phiên luyện" }).click();
  }
  await page.getByRole("button", { name: "Đã khắc phục", exact: true }).click();
  await expect(page.getByText("✓ đã khắc phục").first()).toBeVisible();
});

test("sổ tay ngữ pháp: có nhóm, mức thành thạo, luyện điểm này", async ({ page }) => {
  await page.goto("/vstep/grammar");
  await expect(page.getByRole("heading", { name: "Thì" })).toBeVisible();
  await page.getByRole("button", { name: /Luyện điểm này/ }).first().click();
  const session = page.locator("section", { hasText: /^Luyện:/ }).first();
  await expect(page.getByRole("heading", { name: /^Luyện:/ })).toBeVisible();
  const qc = session.locator("article").first();
  await qc.getByRole("radio").first().click().catch(() => qc.getByRole("textbox").first().fill("x"));
  await qc.getByRole("button", { name: "Kiểm tra" }).click();
  await page.getByRole("button", { name: "Đóng phiên luyện" }).click();
  await expect(page.getByText(/Đúng \d+ · sai \d+/).first()).toBeVisible();
});

test("từ vựng: tìm kiếm & thêm 1 chạm (HSK)", async ({ page }) => {
  await page.goto("/hsk4/vocab");
  // lấy một từ thật của bài 1 (danh sách từ theo đại cương, không ghi cứng trong test)
  const word: string = JSON.parse(readFileSync(path.join(process.cwd(), "content/hsk4/lessons/l01-family/lesson.json"), "utf8")).vocab[1].word;
  await page.getByLabel("Tìm từ").fill(word);
  const item = page.locator("li", { hasText: word }).first();
  await expect(item.getByText("Chưa thêm")).toBeVisible();
  await item.getByRole("button", { name: /Thêm .* vào flashcard/ }).click();
  await expect(item.getByText("Chờ học")).toBeVisible();
});

test("cài đặt: đặt ngày thi → tổng quan đếm ngược; tải file sao lưu", async ({ page }) => {
  await page.goto("/vstep/settings");
  await page.getByLabel("Ngày thi").fill("2027-06-20");
  await page.goto("/vstep");
  await expect(page.getByText("ngày đến kỳ thi")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Việc hôm nay" })).toBeVisible();

  await page.goto("/vstep/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /Tải file sao lưu/ }).click();
  expect((await download).suggestedFilename()).toMatch(/^hoc-luyen-thi-sao-luu-\d{4}-\d{2}-\d{2}\.json$/);
});

test("dữ liệu GĐ 1 (wsl:v1) được chuyển sang cấu trúc mới, không mất lỗi sai", async ({ page }) => {
  await page.goto("/vstep");
  await page.evaluate(() => {
    localStorage.removeItem("wsl:v2:vstep-b2");
    localStorage.setItem(
      "wsl:v1:vstep-b2",
      JSON.stringify({
        lessons: {
          "u01-relationships": {
            steps: { theory: true },
            bestScore: 40,
            mistakes: { "u01-q01": { questionId: "u01-q01", tags: ["EN-GR-PRES-SIMPLE-CONT"], count: 2, lastAt: "2026-11-30T10:00:00.000Z" } },
          },
        },
      }),
    );
  });
  await page.goto("/vstep/mistakes");
  await expect(page.getByText("Sai 2 lần")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("wsl:v1:vstep-b2"))).toBeNull();
});

test("PWA: manifest, icon, service worker", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).display).toBe("standalone");
  for (const icon of ["/icon-192.png", "/icon-512.png"]) {
    const r = await request.get(icon);
    expect(r.ok()).toBe(true);
    expect(r.headers()["content-type"]).toContain("image/png");
  }
  const sw = await request.get("/sw.js");
  expect(sw.headers()["cache-control"]).toContain("no-cache");
});
