"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Volume2 } from "lucide-react";
import type { MockSection } from "@/lib/content/load";
import type { Response } from "@/lib/grading/objective";
import { useVoiceSrc } from "@/lib/audio/use-voice";
import { AudioPlayer } from "../audio-player";
import { SubQuestions } from "../questions/question-card";
import { useLesson } from "../lesson-context";

type Group = { partName: string; q: Extract<MockSection["parts"][number]["questions"][number], { type: "listening_group" }> };

type Props = {
  section: MockSection;
  mode: "exam" | "relaxed";
  answers: Record<string, unknown>;
  onAnswer: (questionId: string, value: Response) => void;
  onFinish: () => void;
};

/**
 * Phần Nghe.
 * - Thi thật: TỰ CHẠY như phòng thi — đọc câu hỏi (vài giây) → audio phát đúng 1 lần, không tạm dừng/tua → thời gian trả lời → nhóm kế tiếp. Không quay lại.
 * - Đề tổng hợp: tự chuyển nhóm bằng nút, nghe lại thoải mái.
 */
export function ListeningRunner(props: Props) {
  const groups = useMemo<Group[]>(
    () =>
      props.section.parts.flatMap((p) =>
        p.questions.flatMap((q) => (q.type === "listening_group" ? [{ partName: p.name, q }] : [])),
      ),
    [props.section],
  );
  // Làm tiếp: bắt đầu từ nhóm đầu tiên chưa trả lời đủ
  const start = useMemo(() => {
    const i = groups.findIndex((g) => {
      const a = (props.answers[g.q.id] as Record<string, number> | undefined) ?? {};
      return g.q.questions.some((s) => a[s.id] === undefined);
    });
    return i < 0 ? 0 : i;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups]);

  return props.mode === "exam" ? <AutoListening {...props} groups={groups} start={start} /> : <ManualListening {...props} groups={groups} start={start} />;
}

function AutoListening({ groups, start, answers, onAnswer, onFinish }: Props & { groups: Group[]; start: number }) {
  const { lang } = useLesson();
  const [gi, setGi] = useState(start);
  const [phase, setPhase] = useState<"read" | "listen" | "answer">("read");
  const [left, setLeft] = useState(0);
  const [needTap, setNeedTap] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const g = groups[gi];
  const url = useVoiceSrc(g.q.audio);
  const many = g.q.questions.length >= 4;
  const readSecs = many ? 15 : 6;
  const answerSecs = many ? 12 : 6;

  const next = () => {
    if (gi + 1 < groups.length) {
      setGi(gi + 1);
      setPhase("read");
    } else onFinish();
  };

  // Đếm ngược các pha "đọc câu hỏi" và "trả lời"
  useEffect(() => {
    if (phase === "listen") return;
    const secs = phase === "read" ? readSecs : answerSecs;
    const end = Date.now() + secs * 1000;
    const tick = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) {
        clearInterval(t);
        if (phase === "read") setPhase("listen");
        else next();
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gi, phase]);

  // Phát audio đúng 1 lần ở pha "nghe"
  useEffect(() => {
    if (phase !== "listen") return;
    const a = audio.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().then(
      () => setNeedTap(false),
      () => setNeedTap(true), // trình duyệt chặn tự phát → hiện nút bấm
    );
  }, [gi, phase]);

  const value = (answers[g.q.id] as Record<string, number> | undefined) ?? {};

  return (
    <div className="space-y-4">
      <audio
        ref={audio}
        key={g.q.id}
        src={url}
        preload="auto"
        onEnded={() => setPhase("answer")}
        onError={() => setPhase("answer")}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-linear-to-r from-accent to-accent-2 p-4 text-white shadow">
        <div>
          <p className="text-sm text-white/85">
            {g.partName} · nhóm {gi + 1}/{groups.length}
          </p>
          <p className="text-lg font-bold">
            {phase === "read" ? "Đọc câu hỏi" : phase === "listen" ? "Đang phát bài nghe — chỉ nghe 1 lần" : "Chọn đáp án"}
          </p>
        </div>
        {phase === "listen" ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-2 font-semibold">
            <Volume2 className="animate-pulse" size={20} /> Đang nghe…
          </span>
        ) : (
          <span className="rounded-full bg-white/20 px-4 py-2 font-mono text-lg font-bold">{left}s</span>
        )}
      </div>
      {needTap && phase === "listen" && (
        <button type="button" onClick={() => void audio.current?.play().then(() => setNeedTap(false))} className="w-full rounded-xl bg-warn px-4 py-3 font-semibold text-white">
          Trình duyệt chặn tự phát — bấm để phát bài nghe
        </button>
      )}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <SubQuestions
          questions={g.q.questions}
          value={value}
          onChange={(v) => onAnswer(g.q.id, v)}
          revealed={false}
          hidePrompts={lang === "zh"}
        />
      </div>
      <p className="text-center text-sm text-muted">Bài nghe chỉ phát một lần. Không thể quay lại nhóm trước.</p>
    </div>
  );
}

function ManualListening({ groups, start, answers, onAnswer, onFinish }: Props & { groups: Group[]; start: number }) {
  const [gi, setGi] = useState(start);
  const g = groups[gi];
  const value = (answers[g.q.id] as Record<string, number> | undefined) ?? {};
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl bg-accent-soft p-4">
        <p className="inline-flex items-center gap-2 font-semibold">
          <Headphones size={18} className="text-accent" /> {g.partName} · nhóm {gi + 1}/{groups.length}
        </p>
        <span className="text-sm text-muted">Đề tổng hợp: nghe lại thoải mái</span>
      </div>
      <AudioPlayer key={g.q.id} src={g.q.audio} maxPlays={null} />
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <SubQuestions questions={g.q.questions} value={value} onChange={(v) => onAnswer(g.q.id, v)} revealed={false} />
      </div>
      <div className="flex justify-between">
        <button type="button" onClick={() => setGi(gi - 1)} disabled={gi === 0} className="rounded-xl border-2 border-border px-4 py-2 font-semibold disabled:opacity-30">
          ← Nhóm trước
        </button>
        {gi + 1 < groups.length ? (
          <button type="button" onClick={() => setGi(gi + 1)} className="rounded-xl bg-accent px-4 py-2 font-semibold text-accent-foreground">
            Nhóm sau →
          </button>
        ) : (
          <button type="button" onClick={onFinish} className="rounded-xl bg-success px-4 py-2 font-semibold text-white">
            Nộp phần Nghe
          </button>
        )}
      </div>
    </div>
  );
}
