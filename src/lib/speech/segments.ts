import { currentVoiceSrc } from "@/lib/audio/use-voice";
import type { Question } from "@/schemas/question";

/** Các dạng đề nói được hỗ trợ: trả lời câu hỏi (VSTEP, HSK), nhìn tranh nói và nghe nhắc lại (HSK). */
export type SpeakingTask = Extract<Question, { type: "open_speaking" | "picture_talk" | "repeat_after" }>;

export const isSpeakingTask = (q: Question): q is SpeakingTask => q.type === "open_speaking" || q.type === "picture_talk" || q.type === "repeat_after";

export type Segment = {
  question: string; // chữ hiện cho thí sinh
  say: string; // giọng máy đọc (khi không có file audio)
  prep: number;
  seconds: number;
  audio?: string; // file mp3 trong public/
  image?: string;
  imageAlt?: string;
  hideText?: boolean; // câu nghe-nhắc-lại: không hiện chữ trong lúc thi
  gradeText: string; // mô tả gửi cho AI chấm và lưu lại
};

const isHsk = (task: SpeakingTask) => task.examPart?.startsWith("hsk4") ?? false;

export function taskTitle(task: SpeakingTask): string {
  if (task.type === "repeat_after") return "听后复述 — Nghe rồi nhắc lại";
  if (task.type === "picture_talk") return task.prompt ?? "看图说话 — Nhìn tranh nói";
  return task.prompt;
}

/**
 * Chia đề nói thành các lượt hỏi–đáp giống phòng thi.
 * VSTEP: Part 1 hỏi lần lượt (~45 giây/câu); Part 2 tình huống + 3 phương án; Part 3 chủ đề + câu hỏi thêm.
 * HSK 4: 听后复述 (40 giây), 看图说话 (chuẩn bị 3', nói 2'), 回答问题 (chuẩn bị 3,5', nói 2').
 */
export function segmentsFor(task: SpeakingTask): Segment[] {
  if (task.type === "repeat_after")
    return [{ question: "请听后复述。", say: task.text, prep: 0, seconds: 40, audio: task.audio, hideText: true, gradeText: `听后复述 — câu gốc: ${task.text}` }];

  if (task.type === "picture_talk") {
    const question = task.prompt ?? "请看图说话。";
    return [{ question, say: question, prep: task.prepSeconds, seconds: task.speakSeconds, image: task.image, imageAlt: task.imageAlt, gradeText: `看图说话 — tranh mô tả: ${task.imageAlt}` }];
  }

  if (isHsk(task)) return [{ question: task.prompt, say: task.prompt, prep: task.prepSeconds, seconds: task.speakSeconds, gradeText: task.prompt }];

  const part = task.examPart?.split(".").pop();
  const spoken = task.prompt.replace(/^\s*Situation:\s*/i, ""); // không đọc to nhãn "Situation:"
  const seg = (question: string, say: string, prep: number, seconds: number): Segment => ({ question, say, prep, seconds, gradeText: question });
  if (part === "S1") return task.cues.map((q, i) => seg(q, i === 0 ? `${task.prompt} ${q}` : q, 0, 45));
  if (part === "S2")
    return [seg(task.prompt, `${spoken} The options are: ${task.cues.join("; ")}. You have one minute to prepare.`, task.prepSeconds, task.speakSeconds)];
  return [seg(task.prompt, `${spoken} You have one minute to prepare.`, task.prepSeconds, task.speakSeconds), ...task.followUps.map((q) => seg(q, q, 0, 40))];
}

/** Phát đề của một lượt rồi gọi `done` đúng một lần. File audio ưu tiên; lỗi thì dùng giọng máy; không có gì thì đi tiếp. */
export function playPrompt(seg: Segment, lang: "en" | "zh", done: () => void) {
  let called = false;
  const next = () => {
    if (called) return;
    called = true;
    done();
  };
  const tts = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return next();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(seg.say);
    u.lang = lang === "zh" ? "zh-CN" : "en-GB";
    u.rate = 0.95;
    u.onend = next;
    u.onerror = next;
    window.speechSynthesis.speak(u);
    // Phòng khi trình duyệt không báo onend
    setTimeout(next, Math.max(4000, seg.say.length * (lang === "zh" ? 350 : 90)));
  };
  if (!seg.audio) return tts();
  const a = new Audio(currentVoiceSrc(seg.audio));
  a.onended = next;
  a.onerror = tts;
  void a.play().catch(tts);
}
