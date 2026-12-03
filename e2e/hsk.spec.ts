import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { Question } from "../src/schemas/question";
import { answerCorrectly } from "./helpers";

const bank = (part: string): Question[] =>
  JSON.parse(readFileSync(path.join(process.cwd(), "content/hsk4/question-bank/hsk4-v3", `${part}.json`), "utf8"));

async function start(page: Page, only: string[], mode: "exam" | "relaxed" = "relaxed") {
  await page.goto("/hsk4/mock/mock-01");
  await page.getByRole("radio", { name: new RegExp(mode === "exam" ? "Thi thật" : "Đề tổng hợp") }).check();
  for (const id of ["Nghe", "Đọc", "Viết", "Nói"]) {
    const box = page.getByRole("checkbox", { name: new RegExp(`^${id}`) });
    if ((await box.isChecked()) !== only.includes(id)) await box.setChecked(only.includes(id));
  }
  await page.getByRole("button", { name: /Bắt đầu (thi|luyện)/ }).click();
}

test("HSK: danh sách thi thử có 2 đề, đủ 4 phần đúng số câu", async ({ page }) => {
  await page.goto("/hsk4/mock");
  await expect(page.getByRole("link", { name: /Đề thi thử HSK 4 số 1/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Đề thi thử HSK 4 số 2/ })).toBeVisible();
  await page.goto("/hsk4/mock/mock-01");
  for (const label of [/Nghe.*32 câu/, /Đọc.*32 câu/, /Viết.*6 bài/, /Nói.*5 bài/]) await expect(page.getByText(label).first()).toBeVisible();
});

test("HSK: làm đúng hết phần Đọc → báo cáo thang 100/300", async ({ page }) => {
  await start(page, ["Đọc"]);
  await page.getByRole("button", { name: /Bắt đầu phần Đọc/ }).click();
  const parts = [bank("R1").slice(0, 10), bank("R2").slice(0, 11), bank("R3").slice(0, 2)];
  for (const [i, items] of parts.entries()) {
    await page.getByRole("tab").nth(i).click();
    const cards = page.locator("article");
    await expect(cards).toHaveCount(items.length);
    for (const [k, q] of items.entries()) await answerCorrectly(cards.nth(k), q);
  }
  await page.getByRole("button", { name: /Nộp phần Đọc/ }).click();
  const score = page.getByTestId("hsk-score");
  await expect(score).toContainText("/ 300");
  await expect(score).toContainText("32/32 câu");
});

test("HSK: phòng thi Viết có tranh đặt câu và đoạn văn đếm chữ", async ({ page }) => {
  await start(page, ["Viết"]);
  await page.getByRole("button", { name: /Bắt đầu phần Viết/ }).click();
  await expect(page.getByRole("tab")).toHaveCount(6);
  await expect(page.getByRole("img", { name: "Tranh đề bài" })).toBeVisible();
  await page.getByRole("tab", { name: /第6题/ }).click();
  await page.getByLabel("Bài viết").fill("我最难忘的一次旅行是去年去北京。");
  await expect(page.getByText("15/80 chữ")).toBeVisible();
});

test("HSK: luyện đặt câu theo tranh (tranh tải được) và đề nói nhìn tranh", async ({ page }) => {
  await page.goto("/hsk4/practice/hsk4-v3.writing.W1");
  const img = page.getByRole("img").first();
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await page.goto("/hsk4/practice/hsk4-v3.speaking.S2");
  await page.locator("ul button").first().click();
  await expect(page.getByRole("img", { name: "Tranh đề bài" })).toBeVisible();
});

test("HSK: audio phần Nghe giải mã được", async ({ page }) => {
  await page.goto("/hsk4/mock");
  for (const id of ["hsk-m1-l1-01", "hsk-m2-l2-11", "hsk-m1-s1-01"]) {
    const seconds = await page.evaluate(async (url) => {
      const buf = await (await fetch(url)).arrayBuffer();
      return (await new AudioContext().decodeAudioData(buf)).duration;
    }, `/audio/hsk4/${id}.mp3`);
    expect(seconds).toBeGreaterThan(5);
  }
});

test("HSK: bài ôn tùy chọn, bài 1 mở ngay; chiến thuật luôn mở", async ({ page }) => {
  await page.goto("/hsk4/learn/l01-family");
  await expect(page.getByText("Bài này chưa mở")).toHaveCount(0);
  await page.goto("/hsk4/learn/s3-writing");
  await expect(page.getByText("Bài này chưa mở")).toHaveCount(0);
  await page.goto("/hsk4/learn/l02-school");
  await expect(page.getByText("Bài này chưa mở")).toBeVisible();
});
