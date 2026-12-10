const HAN = /\p{Script=Han}+/gu;
/** "(ā)" ngay sau chữ Hán: người soạn đã ghi pinyin (thường để dạy thanh điệu) → không chú thêm, tránh mâu thuẫn. */
const GIVEN = /^\s*[（(]\s*[A-Za-z]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹ]/;

export type Run = { text: string; annotate: boolean };

/** Tách chuỗi thành đoạn chữ Hán (cần chú pinyin) và phần còn lại. */
export function hanziRuns(s: string): Run[] {
  const out: Run[] = [];
  let last = 0;
  for (const m of s.matchAll(HAN)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), annotate: false });
    const end = m.index + m[0].length;
    out.push({ text: m[0], annotate: !GIVEN.test(s.slice(end)) });
    last = end;
  }
  if (last < s.length) out.push({ text: s.slice(last), annotate: false });
  return out;
}
