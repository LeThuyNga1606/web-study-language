import { expect, test } from "@playwright/test";
import { answerCorrectly, loadExercises, markLessonsDone } from "./helpers";

const LESSONS = [
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u01-relationships", previous: [] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u02-education", previous: ["u01-relationships"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "s3-writing", previous: ["u01-relationships", "u02-education"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u03-work", previous: ["u01-relationships", "u02-education", "s3-writing"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u04-technology", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u05-environment", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u06-health", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u07-travel", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u08-media", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u09-city", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u10-economy", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u11-science", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u12-society", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u13-sports", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u14-arts", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u15-globalisation", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports", "u14-arts"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "u16-review", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports", "u14-arts", "u15-globalisation"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "s1-listening", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports", "u14-arts", "u15-globalisation", "u16-review"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "s2-reading", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports", "u14-arts", "u15-globalisation", "u16-review", "s1-listening"] },
  { course: "vstep", courseId: "vstep-b2", dir: "vstep-b2", lesson: "s4-speaking", previous: ["u01-relationships", "u02-education", "s3-writing", "u03-work", "u04-technology", "u05-environment", "u06-health", "u07-travel", "u08-media", "u09-city", "u10-economy", "u11-science", "u12-society", "u13-sports", "u14-arts", "u15-globalisation", "u16-review", "s1-listening", "s2-reading"] },
  { course: "hsk4", courseId: "hsk4", dir: "hsk4", lesson: "l01-family", previous: [] as string[] },
];

for (const L of LESSONS) {
  test(`${L.lesson}: làm đúng hết (chấm từng câu) → 100%, đạt, lưu tiến độ`, async ({ page }) => {
    // câu đặt câu / viết đoạn không chấm tự động (hiện thành mục riêng, không nằm trong thẻ bài tập)
    const questions = loadExercises(L.dir, L.lesson).filter((q) => q.type !== "sentence_with_word" && q.type !== "short_writing");
    await page.goto(`/${L.course}`);
    await markLessonsDone(page, L.courseId, L.previous);
    await page.goto(`/${L.course}/learn/${L.lesson}/exercises`);

    await page.getByRole("button", { name: /Chấm từng câu/ }).click();
    const cards = page.locator("article");
    await expect(cards).toHaveCount(questions.length);

    for (const [i, q] of questions.entries()) {
      const card = cards.nth(i);
      await answerCorrectly(card, q);
      await card.getByRole("button", { name: "Kiểm tra" }).click();
      await expect(card.getByText("Chưa đúng"), `câu ${q.id} bị chấm sai`).toHaveCount(0);
      await expect(card.getByText("Chính xác!").first()).toBeVisible();
    }

    await expect(page.getByText(/^100%/)).toBeVisible();
    await expect(page.getByText(/Đạt! Bạn có thể sang bước/)).toBeVisible();

    // Tiến độ được lưu → bước "Bài tập" có dấu tích, trang tổng kết hiện điểm.
    await page.goto(`/${L.course}/learn/${L.lesson}/summary`);
    await expect(page.getByText("Điểm cao nhất", { exact: true })).toBeVisible();
  });
}

test("làm sai → giải thích, link 'Xem lại' trỏ đúng mục lý thuyết, có câu tương tự", async ({ page }) => {
  const questions = loadExercises("vstep-b2", "u01-relationships");
  const idx = questions.findIndex((q) => q.type === "single_choice");
  const q = questions[idx];
  if (q.type !== "single_choice") throw new Error("không có câu single_choice");

  await page.goto("/vstep/learn/u01-relationships/exercises");
  await page.getByRole("button", { name: /Chấm từng câu/ }).click();
  const card = page.locator("article").nth(idx);
  await card.getByRole("radio").nth((q.answer + 1) % q.options.length).click();
  await card.getByRole("button", { name: "Kiểm tra" }).click();

  await expect(card.getByText("Chưa đúng")).toBeVisible();
  await expect(card.getByText("Đáp án đúng:")).toBeVisible();
  await expect(card.getByText("Giải thích:")).toBeVisible();

  const link = card.getByRole("link", { name: /Xem lại:/ }).first();
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/vstep\/learn\/u01-relationships#[a-z0-9-]+$/);

  const similar = card.getByRole("button", { name: /Làm câu tương tự/ });
  if (await similar.count()) {
    await similar.click();
    await expect(card.getByText("Câu tương tự (cùng điểm lý thuyết)")).toBeVisible();
  }

  await link.click();
  await expect(page).toHaveURL(new RegExp(href!.replace(/[#/]/g, (c) => `\\${c}`)), { timeout: 15_000 });
  await expect(page.locator(`[id="${href!.split("#")[1]}"]`)).toBeVisible();
});

test("nộp cả bài khi chưa làm → hỏi xác nhận, 0%, chưa đạt", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships/exercises");
  await page.getByRole("button", { name: /Nộp cả bài/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
  await expect(page.getByText(/^0%/)).toBeVisible();
  await expect(page.getByText(/Chưa đạt 70%/)).toBeVisible();
});

test("khóa bài: unit 2 khóa khi unit 1 chưa xong, mở khi unit 1 hoàn thành", async ({ page }) => {
  await page.goto("/vstep/learn/u02-education");
  await expect(page.getByText("Bài này chưa mở")).toBeVisible();

  await page.goto("/vstep/learn");
  await expect(page.getByText("Đang khóa").first()).toBeVisible();

  await markLessonsDone(page, "vstep-b2", ["u01-relationships"]);
  await page.goto("/vstep/learn/u02-education");
  await expect(page.getByText("Bài này chưa mở")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Mục tiêu bài học" })).toBeVisible();
});

test("lý thuyết: kiểm tra nhanh chấm được, bấm từ gạch chân hiện nghĩa", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships");
  const quiz = page.locator("article article").first(); // thẻ câu hỏi nằm trong bài lý thuyết
  await quiz.getByRole("radio").first().click().catch(async () => {
    await quiz.getByRole("textbox").first().fill("x");
  });
  await quiz.getByRole("button", { name: "Kiểm tra" }).click();
  await expect(quiz.getByText(/Chính xác!|Chưa đúng/).first()).toBeVisible();

  const word = page.locator("main button.cursor-help").first();
  if (await word.count()) {
    await word.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
});

test("áp dụng: đếm từ, nhận cấu trúc bắt buộc, bài nháp được lưu", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships/apply");
  const box = page.locator("textarea").first();
  await box.fill("Hi Jack, I used to live near the park with my family and friends.");
  await expect(page.getByText(/^14\/\d+ từ$/).first()).toBeVisible(); // 14 từ trong câu trên
  await expect(page.getByText("✓ used to").first()).toBeVisible();
  await page.reload();
  await expect(page.locator("textarea").first()).toHaveValue(/I used to live near the park/);
});

test("HSK: bật/tắt pinyin", async ({ page }) => {
  await page.goto("/hsk4/learn/l01-family");
  const pinyin = page.locator(".pinyin").first();
  await expect(pinyin).toBeVisible();
  await page.getByRole("button", { name: /Pinyin: bật/ }).click();
  await expect(pinyin).toBeHidden();
});

for (const L of LESSONS) {
  test(`${L.lesson}: không lộ ký hiệu định dạng (**, _x_) trên màn hình`, async ({ page }) => {
    await page.goto(`/${L.course}`);
    await markLessonsDone(page, L.courseId, L.previous);
    for (const step of ["", "/exercises", "/summary"]) {
      await page.goto(`/${L.course}/learn/${L.lesson}${step}`);
      if (step === "/exercises") await page.getByRole("button", { name: /Chấm từng câu/ }).click();
      await expect(page.getByRole("navigation", { name: "Các bước của bài" })).toBeVisible();
      // mở mọi mục thu gọn để soát cả nội dung bên trong
      await page.locator("main details").evaluateAll((els) => els.forEach((d) => ((d as HTMLDetailsElement).open = true)));
      const text = await page.locator("main").innerText();
      expect(text, `trang ${step || "lý thuyết"}`).not.toContain("**");
      expect(text).not.toMatch(/(^|\s)_[^\s_][^_]*_(\s|[.,;:!?]|$)/m);
    }
  });
}
