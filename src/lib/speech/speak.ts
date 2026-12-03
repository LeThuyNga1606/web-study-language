/**
 * Đọc to bằng giọng máy của trình duyệt (Web Speech API), có xử lý các lỗi hay gặp trên điện thoại:
 *  - gọi cancel() ngay trước speak() làm Android/iOS nuốt mất câu → chỉ cancel khi đang đọc;
 *  - Chrome đôi khi kẹt ở trạng thái "tạm dừng" → resume();
 *  - đối tượng utterance bị dọn rác giữa chừng → giữ tham chiếu;
 *  - không có giọng đúng en-GB → dùng giọng cùng ngôn ngữ (en-US…);
 *  - trình duyệt không đọc được thì phải BÁO, không im lặng.
 * Phải gọi trực tiếp trong sự kiện bấm của người dùng (iOS yêu cầu).
 */
export type SpeakFailure = "unsupported" | "error" | "silent";

const keep: SpeechSynthesisUtterance[] = [];

export function pickVoice<T extends { lang: string }>(voices: T[], lang: string): T | undefined {
  const norm = (s: string) => s.replace("_", "-").toLowerCase();
  const want = norm(lang);
  return voices.find((v) => norm(v.lang).startsWith(want)) ?? voices.find((v) => norm(v.lang).startsWith(want.split("-")[0]));
}

export function speakText(text: string, lang: string, rate: number, onFail: (why: SpeakFailure) => void, onEnd: () => void = () => {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    onFail("unsupported");
    onEnd();
    return;
  }
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) synth.cancel();

  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = rate;
  const voice = pickVoice(synth.getVoices(), lang);
  if (voice) u.voice = voice;

  let started = false;
  const timer = window.setTimeout(() => {
    if (!started) {
      onFail("silent");
      onEnd();
    }
  }, 2500);
  u.onstart = () => {
    started = true;
    window.clearTimeout(timer);
  };
  u.onerror = (e) => {
    window.clearTimeout(timer);
    // "canceled"/"interrupted": người dùng bấm câu khác — không phải lỗi
    if (e.error !== "canceled" && e.error !== "interrupted") onFail("error");
    onEnd();
  };
  u.onend = () => {
    window.clearTimeout(timer);
    keep.splice(keep.indexOf(u), 1);
    onEnd();
  };
  keep.push(u);
  synth.speak(u);
  synth.resume();
}

export const SPEAK_HELP: Record<SpeakFailure, string> = {
  unsupported: "Trình duyệt này không có giọng đọc. Nếu đang mở từ Zalo/Facebook/Messenger, hãy mở bằng Chrome hoặc Safari.",
  error: "Máy không đọc được. Hãy cài giọng đọc tiếng Anh (Cài đặt điện thoại → Văn bản thành giọng nói) rồi thử lại.",
  silent: "Chưa nghe thấy gì? Tắt chế độ im lặng, tăng âm lượng đa phương tiện, và mở bằng Chrome hoặc Safari.",
};
