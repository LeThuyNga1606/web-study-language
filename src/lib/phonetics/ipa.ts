/**
 * IPA cho CẢ CÂU tiếng Anh (giọng Mỹ), ghép từng từ từ CMU Pronouncing Dictionary.
 * Chỉ dùng ở máy chủ (từ điển ~3 MB, không gửi xuống trình duyệt).
 * Giới hạn: không biết ngữ cảnh, nên từ có hai cách đọc (read, live, use…) lấy cách đọc đầu tiên.
 */
import { dictionary } from "cmu-pronouncing-dictionary";

const VOWELS: Record<string, string> = {
  AA: "ɑ", AE: "æ", AH: "ʌ", AO: "ɔ", AW: "aʊ", AY: "aɪ", EH: "ɛ", ER: "ɝ",
  EY: "eɪ", IH: "ɪ", IY: "i", OW: "oʊ", OY: "ɔɪ", UH: "ʊ", UW: "u",
};
const CONSONANTS: Record<string, string> = {
  B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "ɡ", HH: "h", JH: "dʒ", K: "k", L: "l", M: "m", N: "n",
  NG: "ŋ", P: "p", R: "r", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};
/** Cụm phụ âm có thể mở đầu một âm tiết — để đặt dấu trọng âm đúng chỗ. */
const ONSETS = new Set(
  "pr br tr dr kr ɡr fr θr ʃr pl bl kl ɡl fl sl sp st sk sm sn sw tw kw dw θw pj bj kj fj vj mj hj spr str skr spl skw".split(" "),
);
/** Từ chức năng đọc nhẹ trong câu. */
const WEAK: Record<string, string> = { a: "ə", an: "ən", the: "ðə", to: "tə", and: "ənd", of: "əv" };

function arpaToIpa(arpa: string): string {
  const phones = arpa.split(" ").map((p) => {
    const m = /^([A-Z]+)([012])?$/.exec(p)!;
    const [, base, stress] = m;
    if (!(base in VOWELS)) return { ipa: CONSONANTS[base] ?? "", vowel: false, stress: "" };
    let ipa = VOWELS[base];
    if (base === "AH" && stress === "0") ipa = "ə";
    if (base === "ER" && stress === "0") ipa = "ɚ";
    return { ipa, vowel: true, stress: stress ?? "" };
  });

  const syllables = phones.filter((p) => p.vowel).length;
  const marks = new Map<number, string>();
  if (syllables > 1) {
    phones.forEach((p, i) => {
      if (p.stress !== "1" && p.stress !== "2") return;
      let start = i;
      if (start > 0 && !phones[start - 1].vowel && phones[start - 1].ipa !== "ŋ") start--;
      while (start > 0 && !phones[start - 1].vowel && ONSETS.has(phones.slice(start - 1, i).map((x) => x.ipa).join(""))) start--;
      marks.set(start, p.stress === "1" ? "ˈ" : "ˌ");
    });
  }
  return phones.map((p, i) => (marks.get(i) ?? "") + p.ipa).join("");
}

export function wordIpa(word: string): string | null {
  const w = word.toLowerCase().replace(/’/g, "'");
  if (WEAK[w]) return WEAK[w];
  const arpa = dictionary[w];
  if (arpa) return arpaToIpa(arpa);
  // từ ghép nối: well-known → well + known
  if (w.includes("-")) {
    const parts = w.split("-").map(wordIpa);
    if (parts.every(Boolean)) return parts.join("-");
  }
  return null;
}

/**
 * IPA của một câu tiếng Anh; null nếu không nên hiện (có chữ không phải tiếng Anh, hoặc quá nhiều từ lạ).
 * Chấp nhận ký hiệu định dạng **đậm**, _nghiêng_.
 */
export function sentenceIpa(text: string): string | null {
  const plain = text.replace(/\*\*/g, "").replace(/(^|[^\p{L}\p{N}])_|_(?=[^\p{L}\p{N}]|$)/gu, "$1");
  // chữ có dấu (tiếng Việt, Hán), công thức… → không phải câu tiếng Anh thuần
  if (/[^\x00-\x7f’‘“”…–—]/.test(plain) || /[+=→]/.test(plain)) return null;
  const words = plain.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*['’]?|\d+/g);
  if (!words) return null;
  let unknown = 0;
  const out = words.map((w) => {
    const ipa = wordIpa(w) ?? wordIpa(w.replace(/['’]$/, ""));
    if (!ipa) unknown++;
    return ipa ?? w;
  });
  return unknown / words.length > 0.2 ? null : `/${out.join(" ")}/`;
}
