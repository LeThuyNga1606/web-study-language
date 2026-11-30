/**
 * Kiểm tra toàn bộ nội dung trong /content (plan.md mục 12.3 — lớp 1: cấu trúc).
 * Chạy: npm run validate
 */
import { validateAllContent } from "../src/lib/content/load";

async function main() {
  const { errors, checked } = await validateAllContent();

  console.log(`Đã kiểm tra ${checked.length} file:`);
  for (const f of checked) console.log(`  • ${f}`);

  if (errors.length) {
    console.error(`\n✗ ${errors.length} lỗi:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log("\n✓ Nội dung hợp lệ");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
