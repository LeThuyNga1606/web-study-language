/**
 * Điểm thi thử HSK 4 — ƯỚC TÍNH. Cách tính điểm chính thức của HSK 3.0 chưa công bố:
 * Nghe / Đọc: tỷ lệ câu đúng × 100; Viết: trung bình (5 câu đặt câu) và (bài đoạn văn) mỗi nửa 50%, thang 100.
 * Tổng viết = Nghe + Đọc + Viết (thang 300); mốc 180/300 và Nói 60/100 chỉ thấy ở nguồn không chính thức.
 */
export const HSK_PASS_TOTAL = 180;
export const HSK_PASS_SPEAKING = 60;

export const hskObjective = (correct: number, total: number) => (total > 0 ? Math.round((correct / total) * 100) : 0);

/** Điểm AI (0–10) của 5 câu và của đoạn văn → thang 10 (hiển thị ×10). */
export function hskWritingScore(sentences: number[], essay: number | undefined): number {
  const mean = sentences.length ? sentences.reduce((a, b) => a + b, 0) / sentences.length : undefined;
  const parts = [mean, essay].filter((v): v is number => v !== undefined);
  return parts.length ? Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 10) / 10 : 0;
}

export function hskTotal(skills: { listening?: number; reading?: number; writing?: number }) {
  const vals = [skills.listening, skills.reading, skills.writing];
  const counted = vals.filter((v) => v !== undefined).length;
  return { total: vals.reduce<number>((n, v) => n + (v ?? 0), 0), counted, complete: counted === 3 };
}
