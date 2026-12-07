import { expect, test } from "@playwright/test";

test("chọn giọng đọc ở Cài đặt → bài nghe phát đúng bộ giọng đó", async ({ page }) => {
  await page.goto("/vstep/settings");
  await page.getByRole("radio", { name: /Giọng C/ }).check();
  await page.reload();
  await expect(page.getByRole("radio", { name: /Giọng C/ })).toBeChecked();

  await page.goto("/vstep/practice/vstep.listening.L1");
  const start = page.getByRole("button", { name: /Chấm từng câu/ });
  await start.click();
  await expect(page.locator("audio").first()).toHaveAttribute("src", /^\/audio\/vstep\/c\/[a-z0-9-]+\.mp3$/);
  const src = await page.locator("audio").first().getAttribute("src");
  expect((await page.request.get(src!)).ok()).toBe(true);
});

test("khóa HSK không có mục chọn giọng", async ({ page }) => {
  await page.goto("/hsk4/settings");
  await expect(page.getByRole("heading", { name: "Học offline" })).toBeVisible();
  await expect(page.getByText("Giọng đọc bài Nghe")).toHaveCount(0);
});
