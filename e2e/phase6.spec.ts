import { expect, test } from "@playwright/test";

const isoIn = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

test("kế hoạch học: chưa đặt ngày thi → nhắc; đặt ngày thi → có kế hoạch hôm nay & tổng quan", async ({ page }) => {
  await page.goto("/vstep/plan");
  await expect(page.getByText("Chưa đặt ngày thi nên chưa lập được kế hoạch.")).toBeVisible();

  await page.getByRole("link", { name: "Đặt ngày thi trong Cài đặt" }).click();
  await page.locator('input[type="date"]').fill(isoIn(150));
  await page.getByText("T7", { exact: true }).click(); // ngày nghỉ

  await page.goto("/vstep/plan");
  await expect(page.getByTestId("plan-message")).toContainText("Còn 150 ngày");
  await expect(page.getByRole("heading", { name: /^Hôm nay/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "14 ngày tới" })).toBeVisible();
  await expect(page.getByText("Ôn flashcard đến hạn").first()).toBeVisible();
  await expect(page.getByText("Nghỉ", { exact: true }).first()).toBeVisible();

  await page.goto("/vstep");
  const today = page.getByTestId("plan-today");
  await expect(today).toBeVisible();
  await expect(today.getByText("Ôn flashcard đến hạn")).toBeVisible();
});

test("kế hoạch tự điều chỉnh: học xong bài → việc hôm nay chuyển sang bài kế tiếp", async ({ page }) => {
  await page.goto("/vstep/settings");
  await page.locator('input[type="date"]').fill(isoIn(150));
  await page.goto("/vstep");
  const first = await page.getByTestId("plan-today").innerText();
  expect(first).toContain("Lý thuyết");

  // đánh dấu u01 xong lý thuyết → bước đầu tiên của kế hoạch chuyển sang "Bài tập"
  await page.goto("/vstep/learn/u01-relationships");
  await page.getByRole("button", { name: /Đã học xong lý thuyết/ }).click();
  await page.goto("/vstep");
  const second = await page.getByTestId("plan-today").innerText();
  expect(second).not.toBe(first);
});

test("xóa dữ liệu học: có hộp xác nhận và dữ liệu về trống", async ({ page }) => {
  await page.goto("/vstep/learn/u01-relationships");
  await page.getByRole("button", { name: /Đã học xong lý thuyết/ }).click();
  await page.goto("/vstep/settings");
  page.once("dialog", (d) => void d.dismiss());
  await page.getByRole("button", { name: /Xóa dữ liệu khóa này/ }).click();
  await expect(page.getByText("Đã xóa dữ liệu học")).toHaveCount(0); // hủy → không xóa

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: /Xóa dữ liệu khóa này/ }).click();
  await expect(page.getByText("Đã xóa dữ liệu học của khóa này trên máy.")).toBeVisible();
  const raw = await page.evaluate(() => JSON.parse(localStorage.getItem("wsl:v2:vstep-b2") ?? "{}").lessons ?? {});
  expect(Object.keys(raw)).toHaveLength(0);
});

test("gói offline: tải xong → mất mạng vẫn mở được bài học, đề luyện và audio (có tua)", async ({ page, context }) => {
  test.setTimeout(180_000);
  await page.goto("/vstep/settings");
  await page.evaluate(() => navigator.serviceWorker.ready); // service worker (chỉ bản production) đã sẵn sàng
  await page.getByRole("button", { name: /Tải gói offline/ }).click();
  await expect(page.getByTestId("offline-status")).toContainText("Đã có đủ gói offline", { timeout: 150_000 });

  await page.reload(); // để trang được service worker kiểm soát
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);

  await page.goto("/vstep/learn/u01-relationships");
  await expect(page.getByRole("button", { name: /Đã học xong lý thuyết/ })).toBeVisible();
  await page.goto("/vstep/practice/vstep.listening.L1");
  await expect(page.locator("main")).toContainText("Luyện thi theo dạng");
  await page.goto("/vstep/mock");
  await expect(page.getByRole("heading", { name: "Thi thử mô phỏng" })).toBeVisible();
  await page.goto("/vstep/mock/mock-01");
  await expect(page.locator("main")).not.toBeEmpty();
  await expect(page.getByRole("button", { name: /Bắt đầu/ }).first()).toBeVisible();

  // Audio từ bộ nhớ đệm, có hỗ trợ Range (tua)
  const r = await page.evaluate(async () => {
    const res = await fetch("/audio/vstep/vstep-l1-01.mp3", { headers: { Range: "bytes=100-199" } });
    return { status: res.status, len: (await res.arrayBuffer()).byteLength, range: res.headers.get("Content-Range") };
  });
  expect(r.status).toBe(206);
  expect(r.len).toBe(100);
  expect(r.range).toMatch(/^bytes 100-199\//);

  // Làm bài offline vẫn ghi vào localStorage
  await page.goto("/vstep/learn/u01-relationships");
  await page.getByRole("button", { name: /Đã học xong lý thuyết/ }).click();
  const steps = await page.evaluate(() => JSON.parse(localStorage.getItem("wsl:v2:vstep-b2") ?? "{}").lessons?.["u01-relationships"]?.steps);
  expect(steps?.theory).toBeTruthy();

  await context.setOffline(false);
});
