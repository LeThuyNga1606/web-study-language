"use client";

/**
 * Nhận dạng giọng nói có sẵn của trình duyệt (Web Speech API) — miễn phí, dùng làm dự phòng khi AI bận
 * và để so từng từ ngay lập tức khi luyện shadowing. Chrome/Edge hỗ trợ tốt; Safari hỗ trợ một phần.
 */
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function ctor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function browserSttSupported() {
  return !!ctor();
}

/** Bắt đầu nghe; gọi onText mỗi khi có kết quả. Trả về hàm dừng. */
export function startBrowserStt(lang: "en" | "zh", onText: (text: string) => void): (() => void) | null {
  const C = ctor();
  if (!C) return null;
  const r = new C();
  r.lang = lang === "zh" ? "zh-CN" : "en-GB";
  r.continuous = true;
  r.interimResults = true;
  r.onresult = (e) => {
    let text = "";
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
    onText(text.trim());
  };
  r.onerror = () => {};
  try {
    r.start();
  } catch {
    return null;
  }
  return () => {
    try {
      r.stop();
    } catch {
      /* đã dừng */
    }
  };
}

/* ------------------------ So sánh câu mẫu ↔ câu nói ------------------------ */

export type WordMatch = { text: string; ok: boolean };

const normEn = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, " ").split(/\s+/).filter(Boolean);
const normZh = (s: string) => [...s.replace(/[^\p{Script=Han}\p{N}]/gu, "")];

/**
 * Đánh dấu từ nào của câu mẫu xuất hiện (đúng thứ tự) trong câu nói — thuật toán LCS.
 * Tiếng Trung so từng chữ Hán (nhận dạng của trình duyệt không cho biết thanh điệu).
 */
export function compareToTarget(target: string, spoken: string, lang: "en" | "zh"): { words: WordMatch[]; score: number } {
  const t = lang === "zh" ? normZh(target) : normEn(target);
  const s = lang === "zh" ? normZh(spoken) : normEn(spoken);
  const dp = Array.from({ length: t.length + 1 }, () => new Array<number>(s.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--)
    for (let j = s.length - 1; j >= 0; j--) dp[i][j] = t[i] === s[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array<boolean>(t.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < t.length && j < s.length) {
    if (t[i] === s[j]) {
      ok[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const words = t.map((w, k) => ({ text: w, ok: ok[k] }));
  return { words, score: t.length ? Math.round((ok.filter(Boolean).length / t.length) * 100) : 0 };
}
