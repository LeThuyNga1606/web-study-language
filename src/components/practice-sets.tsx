"use client";

import { useState } from "react";
import { ExerciseRunner } from "@/components/questions/exercise-runner";
import type { Question } from "@/schemas/question";

/** Luyện một phần Nghe/Đọc theo từng bộ (mỗi bộ đúng số câu như đề thật, đúng thời gian chế độ Thi). */
export function PracticeSets({ sets, minutes }: { sets: Question[][]; minutes: number }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      {sets.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn bộ câu luyện">
          {sets.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${i === index ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card"}`}
            >
              Bộ {i + 1}
            </button>
          ))}
        </div>
      )}
      <ExerciseRunner key={index} exercises={sets[index]} practicePool={[]} context="practice" timeLimitMinutes={minutes} />
    </div>
  );
}
