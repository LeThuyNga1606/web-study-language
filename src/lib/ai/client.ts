"use client";

import { getSupabase } from "../sync/client";
import type { GradeWritingRequest, WritingFeedback } from "./schema";

/** Gọi API chấm bài Viết (kèm phiên đăng nhập Supabase nếu có). */
export async function requestWritingGrade(input: GradeWritingRequest): Promise<WritingFeedback> {
  const token = (await getSupabase()?.auth.getSession())?.data.session?.access_token;
  const res = await fetch("/api/ai/grade-writing", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(input),
  });
  const data = (await res.json().catch(() => ({}))) as { feedback?: WritingFeedback; error?: string };
  if (!res.ok || !data.feedback) throw new Error(data.error ?? `Lỗi ${res.status}`);
  return data.feedback;
}
