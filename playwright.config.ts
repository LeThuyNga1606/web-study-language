import { defineConfig, devices } from "@playwright/test";

/**
 * Kiểm thử thao tác trên trình duyệt (plan.md 8.1 — Playwright).
 * Chạy: npm run build && npm run e2e
 */
const PORT = 3123;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  fullyParallel: true,
  // Nhiều trình duyệt song song + server Next làm máy quá tải → test chập chờn. 4 luồng là vừa.
  workers: 4,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      testIgnore: /mobile.spec.ts/,
      use: {
        ...devices["Desktop Chrome"],
        // Micro giả lập (phát tiếng bíp) để kiểm thử ghi âm
        permissions: ["microphone"],
        launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
      },
    },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
