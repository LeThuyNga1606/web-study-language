import { expect, test } from "@playwright/test";

const speakingFeedback = {
  segments: [{ question: "Q", transcript: "I usually go for a walk.", comment: "Tốt" }],
  errors: [{ quote: "I goes", type: "grammar", fix: "I go", explain: "chia động từ", theoryTag: null }],
  pronunciation: [{ word: "walk", issue: "đọc rõ /l/", tip: "/wɔːk/ — chữ l câm" }],
  strengths: ["Trả lời đúng trọng tâm"],
  criteria: [
    { key: "task", score: 7, comment: "" },
    { key: "fluency", score: 6.5, comment: "" },
    { key: "pronunciation", score: 6, comment: "" },
    { key: "vocabulary", score: 6.5, comment: "" },
    { key: "grammar", score: 6, comment: "" },
  ],
  overall: 6.5,
  improvedAnswer: "Better answer",
  nextSteps: ["Luyện âm cuối"],
  model: "test",
  gradedAt: new Date().toISOString(),
  durationSec: 3,
};

test("trang Luyện nói: có đề thi & shadowing; ghi âm (micro giả lập) → chấm AI (giả lập)", async ({ page }) => {
  await page.route("**/api/ai/grade-speaking", (route) =>
    route.fulfill({
      json: {
        feedback: {
          transcript: "I really look to my sister",
          words: [
            { text: "look", status: "ok", note: "" },
            { text: "up", status: "missing", note: "bỏ sót 'up'" },
          ],
          tips: ["Nói đủ cụm động từ"],
          accuracy: 82,
          model: "test",
          gradedAt: new Date().toISOString(),
        },
      },
    }),
  );
  await page.goto("/vstep/speaking");
  await expect(page.getByRole("heading", { name: /Luyện theo đề thi/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Part 1/ }).first()).toBeVisible();

  await page.getByRole("button", { name: "Nói theo" }).click();
  await expect(page.getByText("● Đang nghe bạn nói…")).toBeVisible();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Dừng" }).click();
  await expect(page.locator("audio").first()).toBeVisible();
  await page.getByRole("button", { name: /Chấm phát âm bằng AI/ }).click();
  await expect(page.getByText("Chấm phát âm (AI)")).toBeVisible();
  await expect(page.getByText("82%", { exact: true })).toBeVisible();
  await expect(page.getByText(/lần trước: 82%/)).toBeVisible(); // kết quả đã được lưu
  await expect(page.getByText("bỏ sót 'up'").first()).toBeVisible();
});

test("phòng thi nói Part 2: chuẩn bị → ghi âm → xong → chấm AI (giả lập) → lưu kết quả", async ({ page }) => {
  let uploaded = 0;
  await page.route("**/api/ai/grade-speaking", async (route) => {
    const body = route.request().postDataBuffer();
    uploaded = body?.length ?? 0;
    await route.fulfill({ json: { feedback: speakingFeedback } });
  });
  await page.goto("/vstep/practice/vstep.speaking.S2");
  await expect(page.locator("#chien-thuat")).toBeVisible();
  await page.locator("ul button").first().click();
  await page.getByRole("button", { name: /Giám khảo đọc câu hỏi: bật/ }).click(); // tắt giọng đọc cho nhanh
  await page.getByRole("button", { name: /Bắt đầu như phòng thi/ }).click();
  await expect(page.getByText(/Chuẩn bị: \d+:\d{2}/)).toBeVisible();
  await page.getByRole("button", { name: /Sẵn sàng, nói ngay/ }).click();
  await expect(page.getByText(/Đang ghi âm — còn/)).toBeVisible();
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: /Xong câu này/ }).click();
  await expect(page.getByText("Xong! Nghe lại bài nói của bạn:")).toBeVisible();
  await page.getByRole("button", { name: /Chấm bằng AI/ }).click();
  await expect(page.getByText("Kết quả chấm bài nói")).toBeVisible();
  await expect(page.getByText("/wɔːk/ — chữ l câm", { exact: false })).toBeVisible();
  expect(uploaded).toBeGreaterThan(1000); // đã gửi file ghi âm thật

  await page.goto("/vstep/practice/vstep.speaking.S2");
  await expect(page.getByText("Lần chấm gần nhất: 6.5/10")).toBeVisible();
});

test("API chấm nói: không đăng nhập → bị từ chối", async ({ request }) => {
  const r = await request.post("/api/ai/grade-speaking", { multipart: { meta: "{}" } });
  expect([401, 503]).toContain(r.status());
});
