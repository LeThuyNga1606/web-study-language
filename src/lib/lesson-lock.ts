/**
 * Bài nào phải học xong thì bài này mới mở.
 * - Bài chiến thuật (strategy) luôn mở: cần học sớm, song song với các bài chính.
 * - Bài chiến thuật cũng không chặn bài khác.
 * - Bài nền tảng (foundation, vd. ôn HSK 1–3) là tùy chọn: không chặn bài khác.
 * `ordered` = các bài ĐÃ CÓ NỘI DUNG, xếp theo thứ tự lộ trình.
 */
export function prerequisites<T extends { id: string; kind: string }>(ordered: T[], lessonId: string): T[] {
  const i = ordered.findIndex((l) => l.id === lessonId);
  if (i < 0 || ordered[i].kind === "strategy") return [];
  return ordered.slice(0, i).filter((l) => l.kind !== "strategy" && l.kind !== "foundation");
}
