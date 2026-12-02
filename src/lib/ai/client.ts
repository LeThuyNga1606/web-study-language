"use client";

import { getSupabase } from "../sync/client";
import type { GradeWritingRequest, WritingFeedback } from "./schema";
import type { GradeSpeakingMeta, ShadowFeedback, SpeakingFeedback } from "./speaking";

/** Gọi API chấm bài Viết (kèm phiên đăng nhập Supabase nếu có). */
export async function requestWritingGrade(input: GradeWritingRequest): Promise<WritingFeedback> {
  const token = (await (await getSupabase())?.auth.getSession())?.data.session?.access_token;
  const res = await fetch("/api/ai/grade-writing", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => ({}))) as { feedback?: WritingFeedback; error?: string };
  if (!res.ok || !data.feedback) throw new Error(data.error ?? `Lỗi ${res.status}`);
  return data.feedback;
}

/** Gửi bản ghi âm để chấm (mỗi blob một câu hỏi, theo thứ tự meta.questions). */
export async function requestSpeakingGrade<M extends GradeSpeakingMeta["mode"]>(
  meta: Omit<GradeSpeakingMeta, "mode" | "theory" | "partLabel" | "prompt" | "cues"> & {
    mode: M;
    theory?: GradeSpeakingMeta["theory"];
    partLabel?: string;
    prompt?: string;
    cues?: string[];
  },
  clips: Blob[],
  durationSec = 0,
): Promise<M extends "shadow" ? ShadowFeedback : SpeakingFeedback> {
  const token = (await (await getSupabase())?.auth.getSession())?.data.session?.access_token;
  const form = new FormData();
  form.set("meta", JSON.stringify(meta));
  form.set("durationSec", String(Math.round(durationSec)));
  clips.forEach((b, i) => form.set(`audio_${i}`, b, `answer-${i}.${b.type.includes("mp4") ? "m4a" : b.type.includes("ogg") ? "ogg" : "webm"}`));
  const res = await fetch("/api/ai/grade-speaking", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as { feedback?: unknown; error?: string };
  if (!res.ok || !data.feedback) throw new Error(data.error ?? `Lỗi ${res.status}`);
  return data.feedback as M extends "shadow" ? ShadowFeedback : SpeakingFeedback;
}
