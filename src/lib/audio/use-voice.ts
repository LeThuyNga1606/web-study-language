"use client";

import { getSettings, useSettings } from "@/lib/store/actions";
import { readCourse } from "@/lib/store/store";
import { audioCourseId, voiceSrc } from "./voices";

/** URL audio theo giọng người học đã chọn; undefined khi chưa đọc được cài đặt (tránh tải nhầm giọng). */
export function useVoiceSrc(audio: string): string | undefined {
  const s = useSettings(audioCourseId(audio) ?? "vstep-b2");
  return s ? `/${voiceSrc(audio, s.voice)}` : undefined;
}

/** Như trên, dùng ngoài component (lúc bấm phát). */
export function currentVoiceSrc(audio: string): string {
  const id = audioCourseId(audio);
  return `/${id ? voiceSrc(audio, getSettings(readCourse(id)).voice) : audio}`;
}
