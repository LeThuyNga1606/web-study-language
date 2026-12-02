import { expect, test } from "@playwright/test";

/**
 * Phần Nghe thi thật tự chạy ~5 phút thật → dùng đồng hồ giả để tua nhanh,
 * và cho audio "phát xong" ngay (không cần chờ file mp3 chạy thật).
 */
test("thi thật phần Nghe: tự chạy đọc câu hỏi → nghe 1 lần → trả lời → nhóm kế tiếp, hết 14 nhóm tự nộp", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("play"));
      setTimeout(() => this.dispatchEvent(new Event("ended")), 100);
      return Promise.resolve();
    };
  });
  await page.clock.install();
  await page.goto("/vstep/mock/mock-01");
  await page.getByRole("radio", { name: /Thi thật/ }).check();
  for (const id of ["Đọc", "Viết", "Nói"]) await page.getByRole("checkbox", { name: new RegExp(`^${id}`) }).uncheck();
  await page.getByRole("button", { name: /Bắt đầu thi/ }).click();
  await expect(page.getByText(/ĐÚNG MỘT LẦN/)).toBeVisible();
  await page.getByRole("button", { name: /Bắt đầu phần Nghe/ }).click();

  await expect(page.getByText("Đọc câu hỏi")).toBeVisible();
  await expect(page.getByText(/nhóm 1\/14/)).toBeVisible();
  // Trả lời câu đầu của nhóm 1 trong lúc đọc câu hỏi
  await page.locator("[role=radiogroup]").first().getByRole("radio").nth(1).click();

  // Tua từng giây (xen chờ ngắn để React kịp dựng nhóm mới / tạo đồng hồ mới)
  const tick = async () => {
    await page.clock.fastForward(1_000);
    await page.waitForTimeout(25);
  };
  let sawListen = false;
  for (let i = 0; i < 40 && !(await page.getByText(/nhóm 2\/14/).isVisible()); i++) {
    await tick();
    if (await page.getByText(/Đang phát bài nghe/).isVisible()) sawListen = true;
  }
  await expect(page.getByText(/nhóm 2\/14/)).toBeVisible();
  expect(sawListen).toBe(true);

  // Tua tới hết 14 nhóm → tự nộp phần Nghe, hiện báo cáo
  for (let i = 0; i < 700 && !(await page.getByText("Thời gian & kỷ luật làm bài").isVisible()); i++) await tick();
  await expect(page.getByText("Thời gian & kỷ luật làm bài")).toBeVisible();
  await expect(page.getByText(/\/35 câu/)).toBeVisible();
});
