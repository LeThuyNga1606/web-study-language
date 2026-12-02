import { expect, test } from "@playwright/test";

test("home fits the viewport on desktop and mobile", async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1366, 650], [1024, 600], [390, 844], [375, 667], [360, 640]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator(".home-course-stats").first()).toBeVisible({ timeout: 30_000 });
    const layout = await page.evaluate(() => ({
      coursesTop: document.querySelector(".course-grid")!.getBoundingClientRect().top,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      verticalOverflow: document.documentElement.scrollHeight - window.innerHeight,
    }));
    expect(layout.coursesTop).toBeLessThan(320);
    expect(layout.overflow).toBeLessThanOrEqual(1);
    expect(layout.verticalOverflow).toBeLessThanOrEqual(1);
  }
});

test("mixed Vietnamese and Chinese formulas use the UI font for Latin text", async ({ page }) => {
  await page.goto("/hsk4/learn/l01-family");
  const formula = page.locator(".grammar-pattern").first();
  await expect(formula).toBeVisible({ timeout: 30_000 });
  const style = await formula.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { family: computed.fontFamily, size: parseFloat(computed.fontSize) };
  });
  expect(style.family.split(",")[0]).toContain("Be Vietnam Pro");
  expect(style.family).toContain("sans-serif");
  expect(style.size).toBeLessThanOrEqual(18);
});
