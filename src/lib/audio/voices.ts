/**
 * Giọng đọc bài Nghe — người học tự chọn trong Cài đặt của từng khóa.
 * Giọng mặc định nằm ngay đường dẫn ghi trong nội dung (audio/<thư mục>/x.mp3), các giọng khác ở audio/<thư mục>/<id>/x.mp3.
 * Danh sách id phải khớp VOICE_SETS trong scripts/generate_audio.py.
 */
export type VoiceOption = { id: string; label: string; accent: string };

export const VOICE_COURSES: Record<string, { folder: string; sample: string; options: VoiceOption[] }> = {
  "vstep-b2": {
    folder: "vstep",
    sample: "/audio/vstep/vstep-l2-01.mp3",
    options: [
      { id: "a", label: "Giọng A — Ava & Andrew", accent: "Anh–Mỹ" },
      { id: "b", label: "Giọng B — Emma & Brian", accent: "Anh–Mỹ" },
      { id: "c", label: "Giọng C — Libby & Thomas", accent: "Anh–Anh" },
      { id: "d", label: "Giọng D — Jenny & Guy", accent: "Anh–Mỹ" },
      { id: "e", label: "Giọng E — Michelle & Christopher", accent: "Anh–Mỹ" },
    ],
  },
  hsk4: {
    folder: "hsk4",
    sample: "/audio/hsk4/hsk-m1-l1-01.mp3",
    options: [
      { id: "a", label: "Giọng A — 晓晓 Xiaoxiao & 云健 Yunjian", accent: "Phổ thông" },
      { id: "b", label: "Giọng B — 晓伊 Xiaoyi & 云希 Yunxi", accent: "Phổ thông, trẻ trung" },
      { id: "c", label: "Giọng C — 晓伊 Xiaoyi & 云扬 Yunyang", accent: "Phổ thông, kiểu phát thanh" },
      { id: "d", label: "Giọng D — 晓晓 Xiaoxiao & 云健 Yunjian", accent: "Người dẫn là 晓伊" },
      { id: "e", label: "Giọng E — 晓晓 Xiaoxiao & 云夏 Yunxia", accent: "Giọng nam trẻ" },
    ],
  },
};

export const DEFAULT_VOICE = "a";

/** Khóa học của một file audio, suy từ đường dẫn ("audio/vstep/x.mp3" hoặc "/audio/…"). */
export function audioCourseId(audio: string): string | undefined {
  const folder = /^\/?audio\/([^/]+)\//.exec(audio)?.[1];
  return Object.keys(VOICE_COURSES).find((id) => VOICE_COURSES[id].folder === folder);
}

/** Đổi đường dẫn audio sang bản của giọng đã chọn. Đường dẫn lạ giữ nguyên. */
export function voiceSrc(audio: string, voice: string | undefined): string {
  const id = audioCourseId(audio);
  if (!id || !voice || voice === DEFAULT_VOICE || !VOICE_COURSES[id].options.some((v) => v.id === voice)) return audio;
  return audio.replace(/^(\/?audio\/[^/]+\/)([^/]+)$/, `$1${voice}/$2`);
}
