import { expect, test } from "@playwright/test";

test("điện thoại: thanh điều hướng dưới, không tràn ngang", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships");
  await expect(page.getByRole("link", { name: "Học" }).last()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByRole("link", { name: "Thêm" }).click();
  await expect(page).toHaveURL(/\/vstep\/menu$/);
});
