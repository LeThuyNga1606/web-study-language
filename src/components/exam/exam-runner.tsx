"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Clock, Maximize2, Play, ShieldAlert } from "lucide-react";
import type { MockBundle, MockSection } from "@/lib/content/load";
import type { Response } from "@/lib/grading/objective";
import { evaluateObjective } from "@/lib/exam/evaluate";
import { saveClip } from "@/lib/speech/audio-store";
import { attemptsFor, recordAnswers, saveAttempt, updateAttempt } from "@/lib/store/actions";
import { readCourse, useCourseData } from "@/lib/store/store";
import type { AttemptRecord } from "@/lib/store/types";
import { useLesson } from "../lesson-context";
import { ExamReport } from "./exam-report";
import { ListeningRunner } from "./listening-runner";
import { PlacementReport } from "./placement-report";
import { QuestionsRunner } from "./questions-runner";
import { SpeakingRunner, type SpeakingClip } from "./speaking-runner";
import { clock, useBufferedAnswers, useCountdown } from "./use-exam";
import { WritingRunner } from "./writing-runner";

type Kind = AttemptRecord["kind"];

const RULES: Record<string, string[]> = {
  listening: [
    "Bài nghe tự chạy: đọc câu hỏi vài giây → audio phát ĐÚNG MỘT LẦN → thời gian trả lời → nhóm kế tiếp.",
    "Không tạm dừng, không tua, không quay lại nhóm trước.",
    "Hãy đeo tai nghe và kiểm tra âm lượng trước khi bắt đầu.",
  ],
  reading: ["Làm 4 bài đọc theo thứ tự tùy bạn, được quay lại các câu trước trong phần này.", "Dùng bảng điều hướng để xem câu nào chưa làm; đánh dấu 🚩 câu cần xem lại.", "Hết giờ hệ thống tự nộp phần Đọc."],
  writing: ["Hai bài: thư/email (≥120 từ) và bài luận (≥250 từ — tính điểm gấp đôi).", "Gợi ý chia giờ: ~20 phút cho Task 1, ~40 phút cho Task 2.", "Không có gợi ý hay dàn ý. Hết giờ hệ thống tự nộp."],
  speaking: ["Giám khảo (giọng máy) đọc câu hỏi; có thời gian chuẩn bị ở Part 2 và 3.", "Hệ thống tự ghi âm và tự dừng khi hết giờ. Cần cho phép micro.", "Bài nói được chấm bằng AI ở báo cáo (cần đăng nhập)."],
  grammar: ["Chọn đáp án đúng nhất cho từng câu. Được quay lại câu trước."],
};

/** Quy định riêng của HSK 4 (theo đề mẫu chính thức). */
const HSK_RULES: Record<string, string[]> = {
  ...RULES,
  reading: ["32 câu trong 30 phút: chọn từ điền chỗ trống, đọc hiểu, chọn câu điền vào bài văn.", "Được quay lại các câu trước trong phần này; đánh dấu 🚩 câu cần xem lại.", "Hết giờ hệ thống tự nộp phần Đọc."],
  writing: ["5 câu nhìn tranh dùng từ đặt câu + 1 đoạn văn ≥80 chữ, tổng 25 phút.", "Thi trên máy: gõ chữ Hán bằng bộ gõ pinyin — hãy cài và tập bộ gõ trước.", "Không có gợi ý hay dàn ý. Hết giờ hệ thống tự nộp."],
  speaking: ["3 phần, 5 câu: nghe nhắc lại, nhìn tranh nói, trả lời câu hỏi.", "Có thời gian chuẩn bị ở phần 2 và 3; hệ thống tự ghi âm và tự dừng khi hết giờ. Cần cho phép micro.", "Bài nói được chấm bằng AI ở báo cáo (cần đăng nhập)."],
};

export function ExamRunner({ bundle, kind, lessons = [] }: { bundle: MockBundle; kind: Kind; lessons?: { id: string; title: string }[] }) {
  const { courseId } = useLesson();
  const data = useCourseData(courseId);
  const [viewId, setViewId] = useState<string | null>(null);
  if (!data) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  const attempts = attemptsFor(data, bundle.def.id, kind);
  const active = attempts.find((a) => a.status === "in_progress");
  if (active) return <ActiveAttempt key={active.id} attempt={active} bundle={bundle} />;

  const submitted = attempts.filter((a) => a.status === "submitted");
  const viewing = submitted.find((a) => a.id === viewId) ?? submitted[0];

  return (
    <div className="space-y-6">
      {viewing &&
        (kind === "placement" ? (
          <PlacementReport attempt={viewing} bundle={bundle} lessons={lessons} />
        ) : (
          <ExamReport attempt={viewing} bundle={bundle} previous={submitted} />
        ))}
      {submitted.length > 1 && (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-bold">Các lần làm trước</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {submitted.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    setViewId(a.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-pressed={viewing?.id === a.id}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${viewing?.id === a.id ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"}`}
                >
                  {new Date(a.startedAt).toLocaleDateString("vi-VN")} · {a.mode === "exam" ? "thi thật" : "luyện"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Lobby bundle={bundle} kind={kind} hasHistory={submitted.length > 0} />
    </div>
  );
}

/* --------------------------------- Màn hình chờ --------------------------------- */

function Lobby({ bundle, kind, hasHistory }: { bundle: MockBundle; kind: Kind; hasHistory: boolean }) {
  const { courseId } = useLesson();
  // Kiểm tra đầu vào chỉ để biết trình độ → chế độ nhẹ (không khóa, không tự nộp)
  const [mode, setMode] = useState<AttemptRecord["mode"]>(kind === "placement" ? "relaxed" : "exam");
  const [picked, setPicked] = useState<string[]>(bundle.sections.map((s) => s.id));
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [full, setFull] = useState(false);

  const chosen = bundle.sections.filter((s) => picked.includes(s.id));
  const total = chosen.reduce((n, s) => n + s.minutes, 0);

  function start() {
    if (!chosen.length) return;
    const now = new Date().toISOString();
    saveAttempt(courseId, {
      id: `${kind}:${bundle.def.id}:${Date.now()}`,
      kind,
      mockId: bundle.def.id,
      mockName: bundle.def.name,
      mode,
      status: "in_progress",
      startedAt: now,
      sections: chosen.map((s) => s.id),
      sectionIndex: 0,
      answers: {},
      clipKeys: {},
      sectionSeconds: {},
      tabLeaves: 0,
      candidate: kind === "mock" && mode === "exam" ? { name: name.trim(), code: code.trim() } : undefined,
    });
    if (full && mode === "exam") void document.documentElement.requestFullscreen?.().catch(() => {});
  }

  return (
    <section className="rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm md:p-7">
      <h2 className="text-xl font-bold">{hasHistory ? "Làm lần mới" : bundle.def.name}</h2>
      <p className="mt-1 text-muted">{bundle.def.description}</p>

      {kind === "mock" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["exam", "Thi thật", "Có đồng hồ, tự nộp khi hết giờ, khóa phần đã nộp, bài nghe chỉ phát 1 lần, đếm số lần rời tab."],
              ["relaxed", "Đề tổng hợp (luyện)", "Không bị khóa/tự nộp, nghe lại thoải mái, có thể làm từng phần — để luyện cả đề."],
            ] as const
          ).map(([v, title, text]) => (
            <label key={v} className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 ${mode === v ? "border-accent bg-accent-soft/50" : "border-border"}`}>
              <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="mt-1 accent-[var(--accent)]" />
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="text-sm text-muted">{text}</span>
              </span>
            </label>
          ))}
        </div>
      )}

      <h3 className="mt-5 font-semibold">Các phần sẽ làm</h3>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {bundle.sections.map((s) => (
          <li key={s.id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-accent-soft/40 px-4 py-3">
              <input
                type="checkbox"
                checked={picked.includes(s.id)}
                disabled={kind === "placement"}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))}
                className="accent-[var(--accent)]"
              />
              <span className="flex-1">
                <span className="font-semibold">{s.nameVi}</span>
                <span className="ml-2 text-sm text-muted">
                  {s.parts.reduce((n, p) => n + p.questions.reduce((m, q) => m + ("questions" in q ? q.questions.length : 1), 0), 0)} {s.id === "writing" || s.id === "speaking" ? "bài" : "câu"}
                </span>
              </span>
              <span className="text-sm text-muted">~{s.minutes} phút</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-2 inline-flex items-center gap-1 text-sm text-muted">
        <Clock size={14} /> Tổng khoảng {total >= 60 ? `${Math.floor(total / 60)} giờ ${total % 60} phút` : `${total} phút`}
        {kind === "mock" && picked.includes("listening") && " (audio của bộ đề tự tạo ngắn hơn đề thật)"}
      </p>

      {kind === "mock" && mode === "exam" && (
        <div className="mt-4 grid gap-3 rounded-xl bg-warn-soft/50 p-4 sm:grid-cols-2">
          <p className="flex items-start gap-2 text-sm sm:col-span-2">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-warn" />
            Tập thói quen phòng thi: điền thông tin thí sinh (không bắt buộc), tắt thông báo, không mở tab khác.
          </p>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Họ và tên thí sinh" aria-label="Họ và tên" className="rounded-xl border-2 border-border bg-card px-3 py-2 outline-none focus:border-accent" />
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Số báo danh" aria-label="Số báo danh" className="rounded-xl border-2 border-border bg-card px-3 py-2 outline-none focus:border-accent" />
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} className="accent-[var(--accent)]" /> Bật toàn màn hình khi thi
          </label>
        </div>
      )}

      <button
        type="button"
        onClick={start}
        disabled={!chosen.length}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-lg font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-40"
      >
        <Play size={20} /> {kind === "placement" ? "Bắt đầu kiểm tra" : mode === "exam" ? "Bắt đầu thi" : "Bắt đầu luyện"}
      </button>
    </section>
  );
}

/* --------------------------------- Đang làm bài --------------------------------- */

function ActiveAttempt({ attempt, bundle }: { attempt: AttemptRecord; bundle: MockBundle }) {
  const { courseId } = useLesson();
  const sectionId = attempt.sections[attempt.sectionIndex];
  const section = bundle.sections.find((s) => s.id === sectionId) as MockSection;
  const running = attempt.sectionStartedAt !== undefined;
  const exam = attempt.mode === "exam";

  // Đáp án hiển thị lấy từ state cục bộ (ghi vào kho theo lô sau 1.5 giây)
  const [local, setLocal] = useState<Record<string, unknown>>(attempt.answers);
  const buffered = useBufferedAnswers((patch) => updateAttempt(courseId, attempt.id, (a) => ({ ...a, answers: { ...a.answers, ...patch } })));
  const onAnswer = (id: string, value: unknown) => {
    setLocal((l) => ({ ...l, [id]: value }));
    buffered.set(id, value);
  };

  // Đếm số lần rời tab khi đang thi
  useEffect(() => {
    if (!running || !exam) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") updateAttempt(courseId, attempt.id, (a) => ({ ...a, tabLeaves: a.tabLeaves + 1 }));
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [running, exam, courseId, attempt.id]);

  // Cảnh báo khi vô tình đóng trang giữa lúc thi (vẫn làm tiếp được khi mở lại)
  useEffect(() => {
    if (!running || !exam) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [running, exam]);

  function begin() {
    updateAttempt(courseId, attempt.id, (a) => ({ ...a, sectionStartedAt: Date.now() }));
  }

  function finishSection(extra?: { clipKeys?: Record<string, string[]>; answers?: Record<string, unknown> }) {
    buffered.flush();
    const cur = readCourse(courseId).attempts[attempt.id];
    if (!cur) return;
    const secs = cur.sectionStartedAt ? Math.round((Date.now() - cur.sectionStartedAt) / 1000) : 0;
    const last = cur.sectionIndex + 1 >= cur.sections.length;
    let calls: ReturnType<typeof evaluateObjective>["calls"] = [];
    updateAttempt(courseId, attempt.id, (a) => {
      const next: AttemptRecord = {
        ...a,
        answers: { ...a.answers, ...extra?.answers },
        clipKeys: { ...a.clipKeys, ...extra?.clipKeys },
        sectionSeconds: { ...a.sectionSeconds, [sectionId]: secs },
        sectionIndex: last ? a.sectionIndex : a.sectionIndex + 1,
        sectionStartedAt: undefined,
      };
      if (!last) return next;
      const ev = evaluateObjective(bundle, next.answers, next.sections);
      calls = ev.calls;
      return { ...next, status: "submitted", finishedAt: new Date().toISOString(), result: ev.result };
    });
    if (last) {
      // Câu sai → sổ lỗi sai, mức thành thạo lý thuyết, flashcard lỗi sai
      recordAnswers(courseId, calls);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    }
  }

  const deadline = running && exam && section.id !== "listening" && section.id !== "speaking" ? (attempt.sectionStartedAt as number) + section.minutes * 60_000 : null;
  const left = useCountdown(deadline, () => finishSection());

  async function finishSpeaking(clips: SpeakingClip[]) {
    const keys: Record<string, string[]> = {};
    await Promise.all(
      clips.map(async (c, i) => {
        const key = `${courseId}:${attempt.id}:${c.partId}:${i}`;
        await saveClip(key, c.blob);
        (keys[c.partId] ??= []).push(key);
      }),
    );
    finishSection({ clipKeys: keys, answers: { speakingQuestions: clips.map((c) => c.question) } });
  }

  const sectionNo = attempt.sectionIndex + 1;

  if (!running) {
    const cfg = bundle.exam.sections.find((s) => s.id === section.id);
    return (
      <section className="space-y-4 rounded-2xl border-2 border-accent/30 bg-card p-5 shadow-sm md:p-7">
        <p className="text-sm font-semibold text-accent">
          Phần {sectionNo}/{attempt.sections.length}
          {attempt.candidate?.name && ` · Thí sinh: ${attempt.candidate.name}${attempt.candidate.code ? ` (${attempt.candidate.code})` : ""}`}
        </p>
        <h2 className="text-2xl font-bold">
          {section.nameVi} <span className="text-lg font-normal text-muted">({section.name})</span>
        </h2>
        <ul className="space-y-1 text-sm">
          {(cfg?.parts ?? []).map((p) => (
            <li key={p.id}>
              <strong>{p.name}</strong>: {p.desc} — {p.questions} {section.id === "writing" || section.id === "speaking" ? "bài" : "câu"}
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-accent-soft/50 p-4">
          <p className="font-semibold">Quy định phần này</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {((bundle.exam.id.startsWith("hsk") ? HSK_RULES : RULES)[section.id] ?? RULES.grammar).map((r, i) => (
              <li key={i}>{r}</li>
            ))}
            {exam && section.id !== "listening" && section.id !== "speaking" && <li>Thời gian: {section.minutes} phút. Hết giờ hệ thống tự nộp bài.</li>}
            {exam && <li>Đã nộp phần này thì KHÔNG quay lại được.</li>}
          </ul>
        </div>
        <button type="button" onClick={begin} className="inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-accent to-accent-2 px-6 py-3 text-lg font-semibold text-white shadow">
          <Play size={20} /> Bắt đầu phần {section.nameVi}
        </button>
        {sectionNo > 1 && <p className="text-xs text-muted">Bạn đã nộp {sectionNo - 1} phần. Có thể nghỉ ngắn rồi bấm bắt đầu.</p>}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <header className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow backdrop-blur md:top-2">
        <div>
          <p className="text-xs text-muted">
            {attempt.mockName} · {exam ? "Thi thật" : "Luyện"} · phần {sectionNo}/{attempt.sections.length}
          </p>
          <p className="font-bold">{section.nameVi}</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {exam && attempt.tabLeaves > 0 && (
            <span className="inline-flex items-center gap-1 text-warn" title="Số lần rời tab">
              <AlertTriangle size={16} /> {attempt.tabLeaves}
            </span>
          )}
          <button type="button" onClick={() => void document.documentElement.requestFullscreen?.().catch(() => {})} aria-label="Toàn màn hình" className="rounded-full p-1.5 text-muted hover:bg-accent-soft">
            <Maximize2 size={16} />
          </button>
          {left !== null && (
            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-lg font-bold ${left < 300 ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent"}`}>
              <Clock size={16} /> {clock(left)}
            </span>
          )}
        </div>
      </header>

      {section.id === "listening" && (
        <ListeningRunner section={section} mode={attempt.mode} answers={local} onAnswer={(id, v: Response) => onAnswer(id, v)} onFinish={() => finishSection()} />
      )}
      {(section.id === "reading" || section.id === "grammar") && (
        <QuestionsRunner section={section} answers={local} onAnswer={(id, v) => onAnswer(id, v)} onFinish={() => finishSection()} />
      )}
      {section.id === "writing" && <WritingRunner section={section} answers={local} onAnswer={(id, t) => onAnswer(id, t)} onFinish={() => finishSection()} />}
      {section.id === "speaking" && <SpeakingRunner section={section} onFinish={(c) => void finishSpeaking(c)} onSkip={() => finishSection()} />}
    </div>
  );
}
