"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { theoryHref } from "@/lib/theory-href";
import { BookOpen, Check, RotateCcw, Shuffle, X } from "lucide-react";
import { grade, isAnswered, partResults, type GradableQuestion, type GradeResult, type Response } from "@/lib/grading/objective";
import { recordAnswers } from "@/lib/store/actions";
import { useLesson, VocabText } from "../lesson-context";
import { AudioPlayer } from "../audio-player";
import { RichText } from "../rich-text";

const LETTERS = "ABCDEFGH";

/* ------------------------------------------------------------------ */
/* Khung giải thích lỗi sai (F08)                                      */
/* ------------------------------------------------------------------ */

function TheoryLinks({ tags }: { tags: string[] }) {
  const { theory, course } = useLesson();
  const entries = [...new Set(tags)].map((t) => theory[t]).filter(Boolean);
  if (!entries.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {entries.map((e) => (
        <Link
          key={e.id}
          href={theoryHref(course, e)}
          className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent hover:underline"
        >
          <BookOpen size={14} /> Xem lại: {e.title}
        </Link>
      ))}
    </div>
  );
}

function Feedback({
  ok,
  yourAnswer,
  correctAnswer,
  explanation,
  note,
  tags,
}: {
  ok: boolean;
  yourAnswer?: ReactNode;
  correctAnswer?: ReactNode;
  explanation: string;
  note?: string;
  tags: string[];
}) {
  return (
    <div
      className={`mt-4 space-y-2.5 rounded-xl border-l-4 px-4 py-3.5 text-[15px] leading-relaxed ${
        ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft"
      }`}
    >
      <p className={`flex items-center gap-1.5 font-semibold ${ok ? "text-success" : "text-danger"}`}>
        {ok ? <Check size={18} /> : <X size={18} />} {ok ? "Chính xác!" : "Chưa đúng"}
      </p>
      {!ok && (yourAnswer !== undefined || correctAnswer !== undefined) && (
        <div className="space-y-1 rounded-lg bg-card/70 px-3 py-2">
          {yourAnswer !== undefined && (
            <p>
              <span className="text-muted">Bạn chọn: </span>
              {typeof yourAnswer === "string" ? <RichText text={yourAnswer} /> : yourAnswer}
            </p>
          )}
          {correctAnswer !== undefined && (
            <p>
              <span className="text-muted">Đáp án đúng: </span>
              <strong className="font-semibold text-success">
                {typeof correctAnswer === "string" ? <RichText text={correctAnswer} /> : correctAnswer}
              </strong>
            </p>
          )}
        </div>
      )}
      {note && !ok && (
        <p>
          <span className="font-semibold">Vì sao phương án bạn chọn sai: </span>
          <RichText text={note} />
        </p>
      )}
      <p>
        <span className="font-semibold">Giải thích: </span>
        <RichText text={explanation} />
      </p>
      <TheoryLinks tags={tags} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Các ô chọn                                                          */
/* ------------------------------------------------------------------ */

function OptionButton({
  label,
  text,
  selected,
  state,
  disabled,
  onClick,
  multi,
}: {
  label: string;
  text: string;
  selected: boolean;
  state?: "correct" | "wrong" | "missed";
  disabled: boolean;
  onClick: () => void;
  multi?: boolean;
}) {
  const { lang } = useLesson();
  const tone =
    state === "correct"
      ? "border-success bg-success-soft"
      : state === "wrong"
        ? "border-danger bg-danger-soft"
        : state === "missed"
          ? "border-success border-dashed"
          : selected
            ? "border-accent bg-accent-soft"
            : "border-border bg-card hover:border-accent";
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left leading-relaxed transition disabled:cursor-default ${tone}`}
    >
      <span
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center ${multi ? "rounded-md" : "rounded-full"} text-xs font-bold ${
          selected ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"
        }`}
      >
        {label}
      </span>
      <span lang={lang} className={lang === "zh" ? "zh" : ""}>
        <VocabText text={text} plain />
      </span>
    </button>
  );
}

function ChoiceList({
  options,
  value,
  answer,
  revealed,
  onChange,
}: {
  options: string[];
  value: number | undefined;
  answer: number;
  revealed: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <div role="radiogroup" className="mt-4 flex flex-col gap-2.5">
      {options.map((o, i) => (
        <OptionButton
          key={i}
          label={LETTERS[i]}
          text={o}
          selected={value === i}
          disabled={revealed}
          onClick={() => onChange(i)}
          state={revealed ? (i === answer ? "correct" : value === i ? "wrong" : undefined) : undefined}
        />
      ))}
    </div>
  );
}

function TargetText({ text, block = false }: { text: string; block?: boolean }) {
  const { lang } = useLesson();
  const Tag = block ? "p" : "span";
  return (
    <Tag className={lang === "zh" ? "zh" : ""}>
      <VocabText text={text} />
    </Tag>
  );
}

/* ------------------------------------------------------------------ */
/* Thân câu hỏi theo từng loại                                         */
/* ------------------------------------------------------------------ */

type BodyProps<T> = {
  q: T;
  value: Response | undefined;
  onChange: (v: Response) => void;
  revealed: boolean;
  result?: GradeResult;
  /** Chế độ thi: bài nghe chỉ phát đúng số lần quy định. */
  examMode?: boolean;
};

function SingleChoiceBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "single_choice" }>>) {
  const v = value as number | undefined;
  return (
    <>
      <TargetText text={q.prompt} block />
      <ChoiceList options={q.options} value={v} answer={q.answer} revealed={revealed} onChange={onChange} />
      {revealed && (
        <Feedback
          ok={v === q.answer}
          yourAnswer={v !== undefined ? `${LETTERS[v]}. ${q.options[v]}` : "(bỏ trống)"}
          correctAnswer={`${LETTERS[q.answer]}. ${q.options[q.answer]}`}
          explanation={q.explanation}
          note={v !== undefined ? q.optionNotes?.[String(v)] : undefined}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function MultiChoiceBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "multi_choice" }>>) {
  const v = (value as number[] | undefined) ?? [];
  const toggle = (i: number) => onChange(v.includes(i) ? v.filter((x) => x !== i) : [...v, i]);
  const ok = grade(q, v).correct;
  return (
    <>
      <TargetText text={q.prompt} block />
      <p className="mt-1 text-sm text-muted">Chọn tất cả đáp án đúng.</p>
      <div className="mt-4 flex flex-col gap-2.5">
        {q.options.map((o, i) => {
          const isAns = q.answers.includes(i);
          const sel = v.includes(i);
          return (
            <OptionButton
              key={i}
              multi
              label={LETTERS[i]}
              text={o}
              selected={sel}
              disabled={revealed}
              onClick={() => toggle(i)}
              state={revealed ? (isAns && sel ? "correct" : sel ? "wrong" : isAns ? "missed" : undefined) : undefined}
            />
          );
        })}
      </div>
      {revealed && (
        <Feedback
          ok={ok}
          correctAnswer={q.answers.map((i) => LETTERS[i]).join(", ")}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function TrueFalseBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "true_false" }>>) {
  const v = value as boolean | undefined;
  const label = (b: boolean) => (b ? "Đúng" : "Sai");
  return (
    <>
      <TargetText text={q.statement} block />
      <div className="mt-3 grid grid-cols-2 gap-2">
        {[true, false].map((b) => (
          <OptionButton
            key={String(b)}
            label={b ? "Đ" : "S"}
            text={label(b)}
            selected={v === b}
            disabled={revealed}
            onClick={() => onChange(b)}
            state={revealed ? (b === q.answer ? "correct" : v === b ? "wrong" : undefined) : undefined}
          />
        ))}
      </div>
      {revealed && (
        <Feedback
          ok={v === q.answer}
          yourAnswer={v === undefined ? "(bỏ trống)" : label(v)}
          correctAnswer={label(q.answer)}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function FillBlankBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "fill_blank" }>>) {
  const { lang } = useLesson();
  const v = (value as string | undefined) ?? "";
  const ok = grade(q, v).correct;
  const [before, ...rest] = q.prompt.split("___");
  return (
    <>
      <p className={lang === "zh" ? "zh" : ""}>
        <VocabText text={before} />
        <input
          value={v}
          disabled={revealed}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Điền vào chỗ trống"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={`mx-1 w-40 rounded-lg border-2 px-2 py-0.5 outline-none focus:border-accent ${
            revealed ? (ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-accent/40 bg-card"
          }`}
        />
        <VocabText text={rest.join("___")} />
      </p>
      {revealed && (
        <Feedback
          ok={ok}
          yourAnswer={v || "(bỏ trống)"}
          correctAnswer={q.accepted.join("  /  ")}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function WordBankBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "word_bank_fill" }>>) {
  const { lang } = useLesson();
  const v = value as number | undefined;
  const [before, ...rest] = q.prompt.split("___");
  const ok = v === q.answer;
  return (
    <>
      <div data-testid="word-bank" className="flex flex-wrap gap-2">
        {q.bank.map((w, i) => (
          <button
            key={i}
            type="button"
            disabled={revealed}
            onClick={() => onChange(i)}
            className={`rounded-lg border-2 px-3 py-1 ${lang === "zh" ? "zh" : ""} ${
              revealed && i === q.answer
                ? "border-success bg-success-soft"
                : v === i
                  ? revealed
                    ? "border-danger bg-danger-soft"
                    : "border-accent bg-accent-soft"
                  : "border-border bg-card hover:border-accent"
            }`}
          >
            <span className="mr-1 text-xs font-bold text-accent">{LETTERS[i]}</span>
            <VocabText text={w} plain />
          </button>
        ))}
      </div>
      <p className={`mt-3 ${lang === "zh" ? "zh" : ""}`}>
        <VocabText text={before} />
        <span className={`mx-1 inline-block min-w-16 border-b-2 px-2 text-center font-semibold ${v === undefined ? "border-muted text-muted" : "border-accent text-accent"}`}>
          {v === undefined ? "?" : q.bank[v]}
        </span>
        <VocabText text={rest.join("___")} />
      </p>
      {revealed && (
        <Feedback
          ok={ok}
          yourAnswer={v === undefined ? "(bỏ trống)" : q.bank[v]}
          correctAnswer={q.bank[q.answer]}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function ReorderBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "reorder" }>>) {
  const { lang } = useLesson();
  // Lưu chỉ số token (token có thể trùng nhau) dưới dạng chuỗi token theo thứ tự.
  const chosen = (value as string[] | undefined) ?? [];
  // Tính token còn lại theo số lần xuất hiện
  const remaining = [...q.tokens];
  for (const t of chosen) {
    const i = remaining.indexOf(t);
    if (i >= 0) remaining.splice(i, 1);
  }
  const ok = grade(q, chosen).correct;
  const sep = lang === "zh" ? "" : " ";
  const chip = `rounded-lg border-2 px-3 py-1 ${lang === "zh" ? "zh" : ""}`;
  return (
    <>
      <p className="text-sm text-muted">Bấm các từ theo đúng thứ tự để tạo câu. Bấm vào từ đã xếp để bỏ ra.</p>
      <div
        data-testid="reorder-chosen"
        className={`mt-2 flex min-h-12 flex-wrap gap-2 rounded-xl border-2 border-dashed p-2 ${
          revealed ? (ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-accent/40"
        }`}
      >
        {chosen.map((t, i) => (
          <button
            key={`${t}-${i}`}
            type="button"
            disabled={revealed}
            onClick={() => onChange(chosen.filter((_, j) => j !== i))}
            className={`${chip} border-accent bg-accent-soft`}
          >
            {t}
          </button>
        ))}
      </div>
      <div data-testid="reorder-remaining" className="mt-2 flex flex-wrap gap-2">
        {remaining.map((t, i) => (
          <button
            key={`${t}-${i}`}
            type="button"
            disabled={revealed}
            onClick={() => onChange([...chosen, t])}
            className={`${chip} border-border bg-card hover:border-accent`}
          >
            {t}
          </button>
        ))}
      </div>
      {revealed && (
        <Feedback
          ok={ok}
          yourAnswer={chosen.join(sep) || "(chưa xếp)"}
          correctAnswer={q.accepted.map((a) => a.join(sep)).join("  /  ")}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function Passage({ text, title }: { text: string; title?: string }) {
  const { lang } = useLesson();
  return (
    <div className="max-h-[28rem] overflow-y-auto rounded-xl bg-accent-soft/50 p-4 leading-relaxed">
      {title && <h4 className="mb-2 font-semibold">{title}</h4>}
      {text.split(/\n+/).map((para, i) => (
        <p key={i} className={`mb-2 last:mb-0 ${lang === "zh" ? "zh indent-8" : ""}`}>
          <VocabText text={para} />
        </p>
      ))}
    </div>
  );
}

function ReadingBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "reading_passage" }>>) {
  return (
    <>
      <Passage text={q.passage} title={q.title} />
      <SubQuestions questions={q.questions} value={value} onChange={onChange} revealed={revealed} />
    </>
  );
}

const SPEAKER: Record<string, string> = { M: "Nam", W: "Nữ", N: "Người nói" };

function ListeningBody({ q, value, onChange, revealed, examMode }: BodyProps<Extract<GradableQuestion, { type: "listening_group" }>>) {
  const [showScript, setShowScript] = useState(false);
  return (
    <>
      <AudioPlayer key={q.id} src={q.audio} maxPlays={examMode && !revealed ? q.plays : null} />
      <SubQuestions questions={q.questions} value={value} onChange={onChange} revealed={revealed} />
      {revealed && (
        <div className="mt-4">
          <button type="button" onClick={() => setShowScript((v) => !v)} className="text-sm font-semibold text-accent hover:underline">
            {showScript ? "Ẩn lời thoại" : "Xem lời thoại (transcript)"}
          </button>
          {showScript && (
            <div className="mt-2 space-y-1.5 rounded-xl bg-accent-soft/40 p-4 text-sm leading-relaxed">
              {q.transcript
                .split("\n")
                .filter((l) => l.trim())
                .map((line, i) => {
                  const m = line.match(/^([A-Z]):\s*(.*)$/);
                  return (
                    <p key={i}>
                      {m && <span className="mr-1 font-semibold text-accent">{SPEAKER[m[1]] ?? m[1]}:</span>}
                      <VocabText text={m ? m[2] : line} />
                    </p>
                  );
                })}
            </div>
          )}
        </div>
      )}
    </>
  );
}

type Sub = Extract<GradableQuestion, { type: "reading_passage" }>["questions"][number];

export function SubQuestions({
  questions,
  value,
  onChange,
  revealed,
  hidePrompts = false,
}: {
  questions: Sub[];
  value: Response | undefined;
  onChange: (v: Response) => void;
  revealed: boolean;
  hidePrompts?: boolean; // phòng thi nghe HSK: câu hỏi chỉ được NGHE, đề chỉ in phương án
}) {
  const v = (value as Record<string, number> | undefined) ?? {};
  return (
    <>
      <ol className="mt-4 flex flex-col gap-5">
        {questions.map((s, n) => (
          <li key={s.id}>
            <p className="font-medium">
              {n + 1}. {hidePrompts && !revealed ? <span className="text-muted">(nghe câu hỏi)</span> : <TargetText text={s.prompt} />}
            </p>
            <ChoiceList
              options={s.options}
              value={v[s.id]}
              answer={s.answer}
              revealed={revealed}
              onChange={(i) => onChange({ ...v, [s.id]: i })}
            />
            {revealed && (
              <Feedback
                ok={v[s.id] === s.answer}
                yourAnswer={v[s.id] !== undefined ? `${LETTERS[v[s.id]]}. ${s.options[v[s.id]]}` : "(bỏ trống)"}
                correctAnswer={`${LETTERS[s.answer]}. ${s.options[s.answer]}`}
                explanation={s.explanation}
                note={v[s.id] !== undefined ? s.optionNotes?.[String(v[s.id])] : undefined}
                tags={s.theoryTags}
              />
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

function PassageFillBody({ q, value, onChange, revealed }: BodyProps<Extract<GradableQuestion, { type: "passage_sentence_fill" }>>) {
  const { lang } = useLesson();
  const v = (value as number[] | undefined) ?? q.answers.map(() => -1);
  const set = (blank: number, opt: number) => onChange(q.answers.map((_, i) => (i === blank ? opt : (v[i] ?? -1))));
  const pieces = q.passage.split(/\[(\d+)\]/);
  const res = grade(q, v);
  return (
    <>
      <div className="flex flex-col gap-1.5 rounded-xl bg-accent-soft/50 p-3 text-sm">
        {q.options.map((o, i) => (
          <p key={i} className={lang === "zh" ? "zh" : ""}>
            <span className="mr-2 font-bold text-accent">{LETTERS[i]}</span>
            <VocabText text={o} plain />
          </p>
        ))}
      </div>
      <p className={`mt-3 leading-loose ${lang === "zh" ? "zh" : ""}`}>
        {pieces.map((piece, i) => {
          if (i % 2 === 0) return <VocabText key={i} text={piece} />;
          const blank = Number(piece) - 1;
          const ok = res.parts?.[`blank-${blank + 1}`];
          return (
            <select
              key={i}
              aria-label={`Chỗ trống ${blank + 1}`}
              disabled={revealed}
              value={v[blank] ?? -1}
              onChange={(e) => set(blank, Number(e.target.value))}
              className={`mx-1 rounded-lg border-2 px-1 text-base font-semibold ${
                revealed ? (ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-accent bg-card"
              }`}
            >
              <option value={-1}>({blank + 1}) ?</option>
              {q.options.map((_, j) => (
                <option key={j} value={j}>
                  ({blank + 1}) {LETTERS[j]}
                </option>
              ))}
            </select>
          );
        })}
      </p>
      {revealed && (
        <Feedback
          ok={res.correct}
          yourAnswer={v.map((x, i) => `(${i + 1}) ${x >= 0 ? LETTERS[x] : "?"}`).join("  ")}
          correctAnswer={q.answers.map((a, i) => `(${i + 1}) ${LETTERS[a]}`).join("  ")}
          explanation={q.explanation}
          tags={q.theoryTags}
        />
      )}
    </>
  );
}

function Body(props: BodyProps<GradableQuestion>) {
  const { q } = props;
  switch (q.type) {
    case "single_choice":
      return <SingleChoiceBody {...props} q={q} />;
    case "multi_choice":
      return <MultiChoiceBody {...props} q={q} />;
    case "true_false":
      return <TrueFalseBody {...props} q={q} />;
    case "fill_blank":
      return <FillBlankBody {...props} q={q} />;
    case "word_bank_fill":
      return <WordBankBody {...props} q={q} />;
    case "reorder":
      return <ReorderBody {...props} q={q} />;
    case "reading_passage":
      return <ReadingBody {...props} q={q} />;
    case "listening_group":
      return <ListeningBody {...props} q={q} />;
    case "passage_sentence_fill":
      return <PassageFillBody {...props} q={q} />;
  }
}

const TYPE_HINT: Record<GradableQuestion["type"], string> = {
  single_choice: "Chọn 1 đáp án",
  multi_choice: "Chọn nhiều đáp án",
  true_false: "Đúng hay sai?",
  fill_blank: "Điền vào chỗ trống",
  word_bank_fill: "Chọn từ thích hợp điền vào chỗ trống",
  reorder: "Sắp xếp thành câu đúng",
  reading_passage: "Đọc hiểu",
  listening_group: "Nghe hiểu",
  passage_sentence_fill: "Chọn câu điền vào chỗ trống",
};

/* ------------------------------------------------------------------ */
/* Thẻ câu hỏi                                                         */
/* ------------------------------------------------------------------ */

export function QuestionCard({
  q,
  index,
  value,
  onChange,
  revealed,
  onCheck,
  similar = [],
  compact = false,
  examMode = false,
}: {
  q: GradableQuestion;
  index?: number;
  value: Response | undefined;
  onChange: (v: Response) => void;
  revealed: boolean;
  onCheck?: () => void; // có = chế độ "chấm từng câu"
  similar?: GradableQuestion[];
  compact?: boolean;
  examMode?: boolean;
}) {
  const result = revealed ? grade(q, value) : undefined;
  const answered = isAnswered(q, value);
  return (
    <article className={`rounded-2xl border border-border bg-card ${compact ? "p-4" : "p-5"} shadow-sm`}>
      <header className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        {index !== undefined && (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-linear-to-br from-accent to-accent-2 text-xs font-bold text-white">
            {index}
          </span>
        )}
        <span className="font-medium text-muted">{TYPE_HINT[q.type]}</span>
        {result && result.max > 1 && (
          <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-semibold ${result.correct ? "bg-success-soft text-success" : "bg-warn-soft text-warn"}`}>
            {result.score}/{result.max} đúng
          </span>
        )}
      </header>

      <Body q={q} value={value} onChange={onChange} revealed={revealed} result={result} examMode={examMode} />

      {onCheck && !revealed && (
        <button
          type="button"
          onClick={onCheck}
          disabled={!answered}
          className="mt-4 rounded-xl bg-accent px-5 py-2 font-semibold text-accent-foreground shadow-sm transition hover:brightness-110 disabled:opacity-40"
        >
          Kiểm tra
        </button>
      )}

      {revealed && result && !result.correct && similar.length > 0 && <SimilarPractice pool={similar} />}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Câu độc lập tự quản lý trạng thái (kiểm tra nhanh F05, câu tương tự) */
/* ------------------------------------------------------------------ */

export function QuickCheck({ q, index, onResult }: { q: GradableQuestion; index?: number; onResult?: (r: GradeResult) => void }) {
  const { courseId, lessonId } = useLesson();
  const [value, setValue] = useState<Response | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  return (
    <div>
      <QuestionCard
        q={q}
        index={index}
        value={value}
        onChange={setValue}
        revealed={revealed}
        compact
        onCheck={() => {
          setRevealed(true);
          // Ghi vào sổ lỗi sai + mức thành thạo lý thuyết (F12, F21)
          recordAnswers(courseId, partResults(q, value), lessonId || undefined);
          onResult?.(grade(q, value));
        }}
      />
      {revealed && (
        <button
          type="button"
          onClick={() => {
            setValue(undefined);
            setRevealed(false);
          }}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
        >
          <RotateCcw size={14} /> Làm lại câu này
        </button>
      )}
    </div>
  );
}

function SimilarPractice({ pool }: { pool: GradableQuestion[] }) {
  const [i, setI] = useState<number | null>(null);
  if (i === null)
    return (
      <button
        type="button"
        onClick={() => setI(0)}
        className="mt-3 inline-flex items-center gap-1 rounded-xl border-2 border-accent px-4 py-1.5 text-sm font-semibold text-accent hover:bg-accent-soft"
      >
        <Shuffle size={14} /> Làm câu tương tự
      </button>
    );
  const q = pool[i % pool.length];
  return (
    <div className="mt-4 rounded-2xl bg-accent-soft/60 p-3">
      <p className="mb-2 text-sm font-semibold text-accent">Câu tương tự (cùng điểm lý thuyết)</p>
      <QuickCheck key={q.id} q={q} />
      {pool.length > 1 && (
        <button type="button" onClick={() => setI(i + 1)} className="mt-2 text-sm font-medium text-accent hover:underline">
          Câu khác →
        </button>
      )}
    </div>
  );
}
