"use client";

import { X } from "lucide-react";
import type { GradableQuestion } from "@/lib/grading/objective";
import { QuickCheck } from "./questions/question-card";

/** Phiên luyện nhanh: danh sách câu, chấm từng câu, tự ghi sổ lỗi sai & mức thành thạo. */
export function PracticeSession({ title, questions, onClose }: { title: string; questions: GradableQuestion[]; onClose: () => void }) {
  return (
    <section className="rounded-2xl border-2 border-accent bg-accent-soft/40 p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-sm text-muted">{questions.length} câu · đúng 2 lần liên tiếp thì lỗi được đánh dấu “đã khắc phục”.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng phiên luyện" className="rounded-full p-1.5 text-muted hover:bg-card">
          <X size={20} />
        </button>
      </div>
      {questions.length === 0 ? (
        <p className="text-muted">Chưa có câu nào phù hợp.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {questions.map((q, i) => (
            <QuickCheck key={q.id} q={q} index={i + 1} />
          ))}
        </div>
      )}
    </section>
  );
}
