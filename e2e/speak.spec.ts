import { expect, test } from "@playwright/test";

/** Giả lập giọng đọc của trình duyệt để kiểm tra hiệu ứng nút loa. */
test("nút loa: bấm thì sáng lên ngay, đọc xong trở lại bình thường", async ({ page }) => {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    synth.cancel = () => {};
    synth.resume = () => {};
    synth.speak = (u: SpeechSynthesisUtterance) => {
      setTimeout(() => u.dispatchEvent(new Event("start")), 50);
      setTimeout(() => u.dispatchEvent(new Event("end")), 800);
    };
  });
  await page.goto("/vstep/learn/u01-relationships");
  const button = page.getByRole("button", { name: "Nghe đọc" }).first();
  await expect(button).toHaveAttribute("data-playing", "false");
  await button.click();
  await expect(button).toHaveAttribute("data-playing", "true");
  await expect(button).toHaveAttribute("data-playing", "false", { timeout: 5000 });
});

test("nút loa: trình duyệt không đọc được thì hiện hướng dẫn", async ({ page }) => {
  await page.addInitScript(() => {
    window.speechSynthesis.cancel = () => {};
    window.speechSynthesis.speak = () => {}; // câm: không phát sự kiện nào
  });
  await page.goto("/vstep/learn/u01-relationships");
  await page.getByRole("button", { name: "Nghe đọc" }).first().click();
  await expect(page.getByRole("alert").filter({ hasText: "chế độ im lặng" })).toBeVisible({ timeout: 6000 });
});
