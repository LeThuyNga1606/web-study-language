// Chạy Vitest với thư mục làm việc có ký tự ổ đĩa viết HOA.
// Lý do: trên Windows, terminal VS Code hay dùng "c:\…" (viết thường) khiến Vitest nạp module 2 lần
// và báo lỗi "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const vitest = join(cwd, "node_modules", "vitest", "vitest.mjs");
const { status } = spawnSync(process.execPath, [vitest, "run", ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(status ?? 1);
