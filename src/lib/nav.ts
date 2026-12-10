/**
 * Menu của MỖI khóa (plan.md mục 3.1). Dùng chung cấu trúc, nội dung tách theo khóa.
 * `phase` = giai đoạn sẽ làm chức năng này (plan.md mục 13) — hiển thị ở trang "Sắp có".
 */
export type NavKey =
  | "dashboard"
  | "plan"
  | "learn"
  | "review"
  | "practice"
  | "speaking"
  | "mock"
  | "grammar"
  | "vocab"
  | "pronunciation"
  | "mistakes"
  | "settings";

export type NavItem = {
  key: NavKey;
  segment: string; // "" = trang tổng quan
  label: string;
  features: string;
  phase: string;
  description: string;
  primary?: boolean; // hiện ở thanh điều hướng dưới (điện thoại)
};

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", segment: "", label: "Tổng quan", features: "F02", phase: "GĐ 2", description: "Đếm ngược ngày thi, việc hôm nay, kỹ năng, điểm yếu, chuỗi ngày học.", primary: true },
  { key: "plan", segment: "plan", label: "Kế hoạch", features: "F17", phase: "GĐ 6", description: "Lịch học từng ngày từ nay đến ngày thi, tự điều chỉnh theo tiến độ." },
  { key: "learn", segment: "learn", label: "Học", features: "F04–F10", phase: "GĐ 1", description: "Lý thuyết, kiểm tra nhanh, bài tập có giải thích, áp dụng thực tế, tổng kết.", primary: true },
  { key: "review", segment: "review", label: "Ôn tập", features: "F11", phase: "GĐ 2", description: "Flashcard lặp lại ngắt quãng (FSRS): từ vựng, mẫu câu, chữ Hán, lỗi sai.", primary: true },
  { key: "practice", segment: "practice", label: "Luyện thi", features: "F13, F15", phase: "GĐ 3", description: "Luyện từng phần của đề (chế độ Học / Thi) và đề tổng hợp.", primary: true },
  { key: "speaking", segment: "speaking", label: "Luyện nói", features: "F14", phase: "GĐ 4", description: "Shadowing, chấm phát âm/thanh điệu, luyện theo format thi, hội thoại với AI giám khảo." },
  { key: "mock", segment: "mock", label: "Thi thử", features: "F16", phase: "GĐ 5", description: "Thi thử đủ 4 kỹ năng: đồng hồ, khóa phần, audio phát 1 lần, báo cáo quy đổi điểm; kiểm tra đầu vào." },
  { key: "grammar", segment: "grammar", label: "Sổ tay ngữ pháp", features: "F21", phase: "GĐ 2", description: "Tra cứu mọi điểm ngữ pháp theo nhóm, mức thành thạo, luyện riêng từng điểm." },
  { key: "vocab", segment: "vocab", label: "Từ vựng", features: "F18", phase: "GĐ 2", description: "Danh sách từ của khóa, trạng thái đã học, thêm vào flashcard 1 chạm." },
  { key: "pronunciation", segment: "pronunciation", label: "Bảng phát âm", features: "F22", phase: "GĐ 7", description: "Bảng IPA (tiếng Anh) / Pinyin (tiếng Trung), bấm để nghe từng âm." },
  { key: "mistakes", segment: "mistakes", label: "Sổ lỗi sai", features: "F12", phase: "GĐ 2", description: "Mọi câu đã sai, lọc theo kỹ năng / điểm lý thuyết, luyện lại điểm yếu." },
  { key: "settings", segment: "settings", label: "Cài đặt", features: "F17, F19", phase: "GĐ 2 (cơ bản) · GĐ 6", description: "Ngày thi, số thẻ mới/ngày, đăng nhập & đồng bộ, sao lưu dữ liệu." },
];

/** Các mục chưa có trang riêng → dùng trang "Sắp có" chung ([course]/[section]). */
export const PLACEHOLDER_SEGMENTS: string[] = [];

export function navHref(course: string, segment: string) {
  return segment ? `/${course}/${segment}` : `/${course}`;
}
