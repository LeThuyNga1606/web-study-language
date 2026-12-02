import { expect as baseExpect, test } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 30_000 });

for (const course of ["vstep", "hsk4"]) {
  test(`course navigation and metadata: ${course}`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await page.locator(`a[href="/${course}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/${course}$`));
    const routes = await page.locator("aside nav a").evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")!),
    );
    for (const href of routes) {
      await page.locator(`aside nav a[href="${href}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(page.locator("main h1").first()).toBeVisible();
    }
    for (const section of ["practice", "mock"]) {
      await page.locator(`aside nav a[href="/${course}/${section}"]`).click();
      await expect(page).toHaveURL(new RegExp(`/${course}/${section}$`));
      await expect(page.locator("main h1").first()).toBeVisible();
      const detailLink = page.locator(`main a[href^="/${course}/${section}/"]`).first();
      // HSK parts can be listed as upcoming without a question bank yet.
      if (await detailLink.count() === 0) continue;
      await expect(detailLink).toBeVisible();
      const href = await detailLink.getAttribute("href");
      await detailLink.click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await expect(page).toHaveTitle(/.+/);
      await expect(page.locator("main h1").first()).toBeVisible();
    }
    await page.goto(`/${course}/menu`);
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.locator(`aside nav a[href="/${course}/learn"]`).click();
    const lessonLink = page.locator('main a[href*="/learn/"]').first();
    const lesson = await lessonLink.getAttribute("href");
    expect(lesson).toBeTruthy();
    await lessonLink.click();
    await expect(page).toHaveTitle(/Lý thuyết/);
    for (const [segment, title] of [["exercises", /Bài tập/], ["apply", /Áp dụng/], ["summary", /Tổng kết/]] as const) {
      // Direct visits exercise metadata even when lesson progression gates the UI.
      await page.goto(`${lesson}/${segment}`);
      await expect(page).toHaveTitle(title);
    }
    expect(errors, "No browser errors or Next.js prerender diagnostics").toEqual([]);
  });
}
