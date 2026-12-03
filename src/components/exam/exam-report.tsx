"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Eye, EyeOff, Loader2, Sparkles, TrendingUp, XCircle } from "lucide-react";
import type { MockBundle } from "@/lib/content/load";
import { requestSpeakingGrade, requestWritingGrade } from "@/lib/ai/client";
import { loadClip } from "@/lib/speech/audio-store";
import { isGradable, type GradableQuestion, type Response } from "@/lib/grading/objective";
import { HSK_PASS_SPEAKING, HSK_PASS_TOTAL, hskObjective, hskTotal, hskWritingScore } from "@/lib/scoring/hsk";
import { sentenceRequest } from "@/lib/ai/sentence";
import { bandFor, overallScore, reachedB2, SKILL_LABEL, SKILLS, writingScore, type Skill } from "@/lib/scoring/vstep";
import { updateAttempt } from "@/lib/store/actions";
import type { AttemptRecord } from "@/lib/store/types";
import { theoryHref } from "@/lib/theory-href";
import { useLesson } from "../lesson-context";
import { QuestionCard } from "../questions/question-card";
import { WritingFeedbackView } from "../writing-feedback";
import { SpeakingFeedbackView } from "../speaking/speaking-feedback";
import { clock } from "./use-exam";

const tone = (s: number) => (s >= 8 ? "text-success" : s >= 6 ? "text-accent" : s >= 4 ? "text-warn" : "text-danger");

type WTask = { id: string; partId: string; weight: number; prompt: string; minWords: number; modelAnswers: { band: number; text: string }[]; q: Record<string, unknown> };

function writingTasks(bundle: MockBundle): WTask[] {
  const sec = bundle.sections.find((s) => s.id === "writing");
  if (!sec) return [];
  const cfg = bundle.exam.sections.find((s) => s.id === "writing");
  return sec.parts.flatMap((p) =>
    p.questions.flatMap((q) =>
      q.type === "letter" || q.type === "essay"
        ? [{ id: q.id, partId: p.id, weight: cfg?.parts.find((x) => x.id === p.id)?.weight ?? 1, prompt: q.prompt, minWords: q.minWords, modelAnswers: q.modelAnswers, q: q as unknown as Record<string, unknown> }]
        : q.type === "short_writing"
          ? [{ id: q.id, partId: p.id, weight: 1, prompt: q.prompt, minWords: q.minChars ?? q.minWords ?? 0, modelAnswers: q.modelAnswers, q: q as unknown as Record<string, unknown> }]
          : q.type === "sentence_with_word"
            ? [{ id: q.id, partId: p.id, weight: 1, prompt: `看图，用词造句: ${q.word}`, minWords: 0, modelAnswers: [], q: q as unknown as Record<string, unknown> }]
            : [],
    ),
  );
}

/** Tính lại điểm Viết từ kết quả AI: VSTEP (Task 1 × 1 + Task 2 × 2); HSK (5 câu đặt câu + đoạn văn). */
function writingFromFeedback(tasks: WTask[], fb: AttemptRecord["writingFeedback"], hsk: boolean): number | undefined {
  if (!fb) return undefined;
  if (hsk) {
    if (tasks.some((t) => !fb[t.id])) return undefined;
    const isSentence = (t: WTask) => t.q.type === "sentence_with_word";
    return hskWritingScore(
      tasks.filter(isSentence).map((t) => fb[t.id].overall),
      tasks.filter((t) => !isSentence(t)).map((t) => fb[t.id].overall)[0],
    );
  }
  const t1 = tasks[0] && fb[tasks[0].id]?.overall;
  const t2 = tasks[1] && fb[tasks[1].id]?.overall;
  if (t1 === undefined || t2 === undefined) return undefined;
  return writingScore(t1, t2, tasks[0].weight, tasks[1].weight);
}

export function ExamReport({ attempt, bundle, previous = [] }: { attempt: AttemptRecord; bundle: MockBundle; previous?: AttemptRecord[] }) {
  const { courseId, course, theory } = useLesson();
  const result = attempt.result;
  const hsk = bundle.exam.scoring.method === "sum";
  const bands = bundle.exam.scoring.bands;
  const wTasks = writingTasks(bundle);
  const hasWriting = attempt.sections.includes("writing") && wTasks.length > 0;
  const hasSpeaking = attempt.sections.includes("speaking");
  const speakingKeys = Object.entries(attempt.clipKeys);

  const [busy, setBusy] = useState<"writing" | "speaking" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);

  if (!result) return null;
  const scores = result.scores;
  const overall = overallScore(scores);

  async function gradeWriting() {
    setBusy("writing");
    setError(null);
    try {
      const fb: NonNullable<AttemptRecord["writingFeedback"]> = { ...attempt.writingFeedback };
      for (const t of wTasks) {
        if (fb[t.id]) continue;
        const q = t.q as { type: string; register?: string; letterType?: string; essayType?: string; requiredPoints?: string[]; word: string; imageAlt?: string; sampleAnswers: string[] };
        const spec =
          q.type === "sentence_with_word"
            ? sentenceRequest(q)
            : {
                kind: q.type === "letter" ? ("letter" as const) : q.type === "short_writing" ? ("short_writing" as const) : ("essay" as const),
                prompt: t.prompt,
                requiredPoints: q.requiredPoints ?? [],
                register: q.register as "formal" | "informal" | undefined,
                letterType: q.letterType,
                essayType: q.essayType,
                ...(q.type === "short_writing" ? { minChars: t.minWords || undefined } : { minWords: t.minWords }),
                mustUse: [],
                anchors: t.modelAnswers.slice(0, 3).map((m) => ({ band: m.band, text: m.text })),
              };
        fb[t.id] = await requestWritingGrade({
          course: course === "hsk4" ? "hsk4" : "vstep",
          ...spec,
          theory: Object.values(theory)
            .slice(0, 80)
            .map((x) => ({ id: x.id, title: x.title })),
          text: String(attempt.answers[t.id] ?? "") || "(không viết gì)",
        });
        updateAttempt(courseId, attempt.id, (a) => ({ ...a, writingFeedback: { ...a.writingFeedback, [t.id]: fb[t.id] } }));
      }
      const w = writingFromFeedback(wTasks, fb, hsk);
      updateAttempt(courseId, attempt.id, (a) => ({ ...a, writingFeedback: fb, result: a.result && w !== undefined ? { ...a.result, scores: { ...a.result.scores, writing: w } } : a.result }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function gradeSpeaking() {
    setBusy("speaking");
    setError(null);
    try {
      const flat = speakingKeys.flatMap(([partId, keys]) => keys.map((k, i) => ({ partId, key: k, i })));
      const blobs: Blob[] = [];
      for (const f of flat) {
        const b = await loadClip(f.key);
        if (!b) throw new Error("Không tìm thấy file ghi âm trên máy này (có thể bạn thi ở thiết bị khác).");
        blobs.push(b);
      }
      const questions = (attempt.answers["speakingQuestions"] as string[] | undefined) ?? flat.map((_, i) => `Câu ${i + 1}`);
      const fb = await requestSpeakingGrade(
        { course: course === "hsk4" ? "hsk4" : "vstep", mode: "answer", partLabel: hsk ? "HSK 4 口语 — thi thử đủ 3 phần" : "VSTEP Speaking — thi thử đủ 3 phần", questions: questions.slice(0, blobs.length), theory: Object.values(theory).slice(0, 80).map((x) => ({ id: x.id, title: x.title })) },
        blobs,
        Number(attempt.sectionSeconds.speaking ?? 0),
      );
      updateAttempt(courseId, attempt.id, (a) => ({ ...a, speakingFeedback: fb, result: a.result ? { ...a.result, scores: { ...a.result.scores, speaking: fb.overall } } : a.result }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const skill100 = (k: Skill) => {
    if (k === "listening" || k === "reading") return result.raw[k] ? hskObjective(result.raw[k].correct, result.raw[k].total) : undefined;
    return scores[k] === undefined ? undefined : Math.round(scores[k]! * 10);
  };
  const hskSum = hskTotal({ listening: skill100("listening"), reading: skill100("reading"), writing: skill100("writing") });
  const prevScores = previous.filter((p) => p.id !== attempt.id && p.result).map((p) => ({ at: p.startedAt, o: overallScore(p.result!.scores).score })).filter((x) => x.o !== null);
  const objectiveSections = bundle.sections.filter((s) => attempt.sections.includes(s.id) && result.raw[s.id]);

  return (
    <div className="space-y-5">
      {/* Điểm tổng */}
      <section className="rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm">
        {hsk ? (
          <div data-testid="hsk-score">
            <p className="text-sm text-muted">
              {attempt.mockName} · {new Date(attempt.startedAt).toLocaleString("vi-VN")} · {attempt.mode === "exam" ? "Thi thật" : "Đề tổng hợp (luyện)"}
            </p>
            <p className="mt-1 text-3xl font-bold text-accent">
              {hskSum.counted ? hskSum.total : "—"} <span className="text-base text-muted">/ 300</span>
            </p>
            {hskSum.complete ? (
              <p className={`font-medium ${hskSum.total >= HSK_PASS_TOTAL ? "text-success" : "text-warn"}`}>
                {hskSum.total >= HSK_PASS_TOTAL ? "Đạt mốc tham khảo" : "Chưa đạt mốc tham khảo"} {HSK_PASS_TOTAL}/300
              </p>
            ) : (
              <p className="text-sm text-muted">Tạm tính từ {hskSum.counted}/3 phần viết. Chấm bài Viết bằng AI bên dưới để đủ điểm.</p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SKILLS.map((k) => (
                <div key={k} className="rounded-xl bg-accent-soft/50 p-3 text-center">
                  <p className="text-sm text-muted">{SKILL_LABEL[k]}</p>
                  <p className="text-2xl font-bold">{skill100(k) ?? "—"}</p>
                  <p className="text-[11px] text-muted">{result.raw[k] ? `${result.raw[k].correct}/${result.raw[k].total} câu` : attempt.sections.includes(k) ? "chờ AI chấm" : "không thi"}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-warn">
              ƯỚC TÍNH: cách tính điểm chính thức và điểm đỗ HSK 3.0 chưa công bố (mốc {HSK_PASS_TOTAL}/300, Nói {HSK_PASS_SPEAKING}/100 lấy từ nguồn không chính thức). Phần Nói chấm riêng, không cộng vào 300.
            </p>
          </div>
        ) : (
          <>
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-white shadow-lg">
            <span className="text-3xl font-bold">{overall.score ?? "—"}</span>
            <span className="text-xs text-white/85">/ 10</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">
              {attempt.mockName} · {new Date(attempt.startedAt).toLocaleString("vi-VN")} · {attempt.mode === "exam" ? "Thi thật" : "Đề tổng hợp (luyện)"}
            </p>
            {overall.score !== null ? (
              <>
                <p className="text-xl font-bold">{bandFor(overall.score, bands)}</p>
                <p className={`flex items-center gap-1 font-medium ${reachedB2(overall.score) ? "text-success" : "text-warn"}`}>
                  {reachedB2(overall.score) ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {reachedB2(overall.score) ? "Đạt mức mục tiêu B2 (≥ 6.0)" : "Chưa đạt mục tiêu B2 (≥ 6.0)"}
                </p>
                {!overall.complete && <p className="text-xs text-muted">Tạm tính từ {overall.counted}/4 kỹ năng. Điểm chính thức khi đủ 4 kỹ năng (chấm Viết & Nói bằng AI bên dưới).</p>}
              </>
            ) : (
              <p className="text-muted">Chưa có điểm.</p>
            )}
            <p className="mt-1 text-xs text-warn">Điểm Nghe/Đọc quy đổi tuyến tính, điểm Viết/Nói do AI chấm — đều là ƯỚC TÍNH.</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SKILLS.map((k: Skill) => {
            const v = scores[k];
            const taken = attempt.sections.includes(k);
            return (
              <div key={k} className="rounded-xl bg-accent-soft/50 p-3 text-center">
                <p className="text-sm text-muted">{SKILL_LABEL[k]}</p>
                <p className={`text-2xl font-bold ${v === undefined ? "text-muted" : tone(v)}`}>{v ?? "—"}</p>
                <p className="text-[11px] text-muted">
                  {!taken ? "không thi" : v === undefined ? (k === "writing" || k === "speaking" ? "chờ AI chấm" : "—") : result.raw[k] ? `${result.raw[k].correct}/${result.raw[k].total} câu` : "AI chấm"}
                </p>
              </div>
            );
          })}
        </div>

          </>
        )}

        {!hsk && prevScores.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1 text-sm text-muted">
            <TrendingUp size={16} /> Các lần trước: {prevScores.map((p) => p.o).join(" → ")} → <strong className="text-foreground">{overall.score ?? "—"}</strong>
          </p>
        )}
      </section>

      {/* Thời gian & kỷ luật */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-lg font-bold">Thời gian & kỷ luật làm bài</h2>
        <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          {attempt.sections.map((id) => {
            const sec = bundle.sections.find((s) => s.id === id);
            const used = attempt.sectionSeconds[id];
            return (
              <li key={id} className="flex justify-between rounded-lg bg-accent-soft/40 px-3 py-2">
                <span>{sec?.nameVi ?? id}</span>
                <span className="font-mono">
                  {used !== undefined ? clock(Math.round(used)) : "—"}
                  {sec && <span className="text-muted"> / {sec.minutes}:00</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-sm">
          Số lần rời tab khi thi: <strong className={attempt.tabLeaves ? "text-warn" : "text-success"}>{attempt.tabLeaves}</strong>
          {attempt.tabLeaves > 0 && <span className="text-muted"> — thi thật không được mở thêm trang khác.</span>}
        </p>
      </section>

      {/* Chi tiết từng phần */}
      {Object.keys(result.parts).length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Kết quả từng phần thi</h2>
          <ul className="mt-3 space-y-2.5">
            {objectiveSections.flatMap((s) =>
              s.parts.map((p) => {
                const r = result.parts[p.id];
                if (!r) return null;
                const pct = Math.round((r.correct / r.total) * 100);
                return (
                  <li key={`${s.id}-${p.id}`} className="text-sm">
                    <div className="flex justify-between">
                      <span>
                        {s.nameVi} · {p.name}
                      </span>
                      <span className="text-muted">
                        {r.correct}/{r.total} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-accent-soft">
                      <div className={`h-full rounded-full ${pct >= 80 ? "bg-success" : pct >= 60 ? "bg-accent" : pct >= 40 ? "bg-warn" : "bg-danger"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              }),
            )}
          </ul>
        </section>
      )}

      {result.weakTags.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Điểm cần ôn lại</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {result.weakTags.slice(0, 10).map(([tag, n]) => {
              const e = theory[tag];
              return (
                <li key={tag}>
                  {e ? (
                    <Link href={theoryHref(course, e)} className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-3 py-1 text-sm font-medium text-danger hover:underline">
                      <BookOpen size={14} /> {e.title} · sai {n}
                    </Link>
                  ) : (
                    <span className="rounded-full bg-danger-soft px-3 py-1 text-sm text-danger">
                      {tag} · sai {n}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href={`/${course}/mistakes`} className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
            Mở Sổ lỗi sai để luyện lại →
          </Link>
        </section>
      )}

      {/* Viết */}
      {hasWriting && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Bài Viết</h2>
            {Object.keys(attempt.writingFeedback ?? {}).length < wTasks.length && (
              <button type="button" onClick={gradeWriting} disabled={busy !== null} className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-4 py-2 font-semibold text-white shadow disabled:opacity-50">
                {busy === "writing" ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {busy === "writing" ? "AI đang chấm…" : `Chấm ${wTasks.length} bài Viết bằng AI`}
              </button>
            )}
          </div>
          {wTasks.map((t, i) => {
            const fb = attempt.writingFeedback?.[t.id];
            return (
              <div key={t.id} className="mt-4">
                <p className="font-semibold">
                  {hsk ? `第${i + 1}题` : `Task ${i + 1}`} {fb && <span className={`ml-2 ${tone(fb.overall)}`}>{fb.overall}/10</span>}
                </p>
                <p className="mt-1 whitespace-pre-line rounded-xl bg-accent-soft/40 p-3 text-sm">{String(attempt.answers[t.id] ?? "(bỏ trống)")}</p>
                {fb && <WritingFeedbackView feedback={fb} />}
              </div>
            );
          })}
        </section>
      )}

      {/* Nói */}
      {hasSpeaking && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Phần Nói</h2>
            {speakingKeys.length > 0 && !attempt.speakingFeedback && (
              <button type="button" onClick={gradeSpeaking} disabled={busy !== null} className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-4 py-2 font-semibold text-white shadow disabled:opacity-50">
                {busy === "speaking" ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {busy === "speaking" ? "AI đang nghe & chấm…" : "Chấm phần Nói bằng AI"}
              </button>
            )}
          </div>
          {speakingKeys.length === 0 && <p className="mt-2 text-sm text-muted">Bạn đã bỏ qua phần Nói.</p>}
          {attempt.speakingFeedback && <SpeakingFeedbackView feedback={attempt.speakingFeedback} />}
        </section>
      )}
      {error && <p className="rounded-xl bg-warn-soft p-3 text-sm text-warn">{error} Bài làm của bạn vẫn được giữ — thử chấm lại sau.</p>}

      {/* Xem lời giải */}
      {objectiveSections.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <button type="button" onClick={() => setShowReview((v) => !v)} className="inline-flex items-center gap-2 text-lg font-bold text-accent">
            {showReview ? <EyeOff size={18} /> : <Eye size={18} />} {showReview ? "Ẩn lời giải" : "Xem lời giải từng câu"}
          </button>
          {showReview && (
            <div className="mt-4 space-y-4">
              {objectiveSections.flatMap((s) =>
                s.parts.flatMap((p) =>
                  p.questions.filter(isGradable).map((q) => (
                    <QuestionCard key={q.id} q={q as GradableQuestion} value={attempt.answers[q.id] as Response | undefined} onChange={() => {}} revealed compact />
                  )),
                ),
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
