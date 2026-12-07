"use client";

import { useSettings } from "@/lib/store/actions";
import { VOICE_COURSE_ID, voiceSrc } from "./voices";

/** URL audio theo giọng người học đã chọn; undefined khi chưa đọc được cài đặt (tránh tải nhầm giọng). */
export function useVoiceSrc(audio: string): string | undefined {
  const s = useSettings(VOICE_COURSE_ID);
  return s ? `/${voiceSrc(audio, s.voice)}` : undefined;
}
