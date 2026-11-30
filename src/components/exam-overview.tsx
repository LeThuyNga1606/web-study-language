import type { ExamFormat } from "@/schemas/exam";
import { Badge, Card } from "./ui";

const TYPE_LABEL: Record<string, string> = {
  listening_group: "Nghe – chọn đáp án",
  reading_passage: "Đọc hiểu",
  word_bank_fill: "Chọn từ điền trống",
  passage_sentence_fill: "Điền câu vào bài",
  sentence_with_word: "Đặt câu với từ cho sẵn",
  short_writing: "Viết đoạn văn",
  letter: "Viết thư / email",
  essay: "Viết luận",
  repeat_after: "Nghe – nhắc lại",
  picture_talk: "Nhìn tranh nói",
  open_speaking: "Nói tự do",
};

function formatSeconds(s: number) {
  return s % 60 === 0 ? `${s / 60} phút` : `${s} giây`;
}

/** Hiển thị cấu trúc đề thi đọc từ file cấu hình (content/<khóa>/exams/*.json). */
export function ExamOverview({ exam }: { exam: ExamFormat }) {
  const totalQuestions = exam.sections.flatMap((s) => s.parts).reduce((n, p) => n + p.questions, 0);
  const lang = exam.courseId === "hsk4" ? "zh" : undefined;

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{exam.name}</h2>
          <p className="text-sm text-muted">
            {totalQuestions} câu / nhiệm vụ · ~{exam.totalMinutes} phút
            {exam.prepMinutes ? ` (gồm ${exam.prepMinutes} phút chuẩn bị)` : ""}
          </p>
        </div>
        {exam.verified ? <Badge>Theo tài liệu chính thức</Badge> : <Badge tone="warn">Cần đối chiếu bản gốc</Badge>}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {exam.sections.map((s) => (
          <div key={s.id} className="rounded-xl border border-border">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
              <span className="font-medium">
                <span lang={lang} className={lang ? "zh" : ""}>
                  {s.name}
                </span>{" "}
                <span className="text-muted">· {s.nameVi}</span>
              </span>
              <span className="text-sm text-muted">{s.minutes} phút</span>
            </div>
            <ul className="divide-y divide-border text-sm">
              {s.parts.map((p) => (
                <li key={p.id} className="flex flex-col gap-0.5 px-4 py-2 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span lang={lang} className={`font-medium ${lang ? "zh" : ""}`}>
                      {p.name}
                    </span>{" "}
                    — {p.desc}
                  </span>
                  <span className="shrink-0 text-muted">
                    {p.questions} câu · {TYPE_LABEL[p.type] ?? p.type}
                    {p.audioPlays ? ` · nghe ${p.audioPlays} lần` : ""}
                    {p.minWords ? ` · ≥${p.minWords} từ` : ""}
                    {p.minChars ? ` · ≥${p.minChars} chữ` : ""}
                    {p.speakSeconds ? ` · nói ${formatSeconds(p.speakSeconds)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-4 text-sm">
        {exam.scoring.bands.length > 0 && (
          <p>
            <span className="font-medium">Quy đổi: </span>
            {exam.scoring.bands.map((b) => `${b.label}: ${b.min}–${b.max}`).join(" · ")}
          </p>
        )}
        {exam.scoring.pass !== undefined && (
          <p>
            <span className="font-medium">Điểm đạt: </span>
            {exam.scoring.pass}/{exam.scoring.total ?? exam.scoring.scale}{" "}
            {!exam.scoring.passVerified && <Badge tone="warn">ước tính</Badge>}
          </p>
        )}
        {exam.notes.length > 0 && (
          <ul className="mt-2 list-disc pl-5 text-muted">
            {exam.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
