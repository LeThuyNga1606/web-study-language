/**
 * Giọng đọc bài Nghe VSTEP — người học tự chọn trong Cài đặt.
 * Giọng mặc định nằm ngay đường dẫn ghi trong nội dung (audio/vstep/x.mp3), các giọng khác ở audio/vstep/<id>/x.mp3.
 * Danh sách id phải khớp VOICE_SETS trong scripts/generate_audio.py.
 */
export const VOICE_OPTIONS = [
  { id: "a", label: "Giọng A — Ava & Andrew", accent: "Anh–Mỹ" },
  { id: "b", label: "Giọng B — Emma & Brian", accent: "Anh–Mỹ" },
  { id: "c", label: "Giọng C — Libby & Thomas", accent: "Anh–Anh" },
  { id: "d", label: "Giọng D — Jenny & Guy", accent: "Anh–Mỹ" },
  { id: "e", label: "Giọng E — Michelle & Christopher", accent: "Anh–Mỹ" },
] as const;

export const DEFAULT_VOICE = "a";
/** Khóa học có nhiều giọng đọc. */
export const VOICE_COURSE_ID = "vstep-b2";

/** Đổi đường dẫn audio (có hoặc không có "/" đầu) sang bản của giọng đã chọn. Audio khóa khác giữ nguyên. */
export function voiceSrc(audio: string, voice: string | undefined): string {
  if (!voice || voice === DEFAULT_VOICE || !VOICE_OPTIONS.some((v) => v.id === voice)) return audio;
  return audio.replace(/^(\/?audio\/vstep\/)([^/]+)$/, `$1${voice}/$2`);
}
