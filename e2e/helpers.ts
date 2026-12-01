import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { Question } from "../src/schemas/question";

/** Đọc thẳng nội dung bài để biết đáp án đúng. */
export function loadExercises(courseDir: string, lessonId: string): Question[] {
  const file = path.join(process.cwd(), "content", courseDir, "lessons", lessonId, "exercises.json");
  return JSON.parse(readFileSync(file, "utf8"));
}

/** Khóa bài: đánh dấu các bài trước là đã hoàn thành (giả lập tiến độ trong localStorage). */
export async function markLessonsDone(page: Page, courseId: string, lessonIds: string[]) {
  await page.evaluate(
    ({ courseId, lessonIds }) => {
      const now = new Date().toISOString();
      const lessons: Record<string, unknown> = {};
      for (const id of lessonIds)
        lessons[id] = { steps: { theory: true, exercises: true, apply: true, summary: true }, bestScore: 100, updatedAt: now };
      const empty = { cards: {}, mistakes: {}, theoryStats: {}, skillStats: {}, studyLog: {}, settings: {} };
      localStorage.setItem(`wsl:v2:${courseId}`, JSON.stringify({ version: 2, ...empty, lessons }));
    },
    { courseId, lessonIds },
  );
}

/** Trả lời ĐÚNG một câu trong thẻ câu hỏi. */
export async function answerCorrectly(card: Locator, q: Question) {
  switch (q.type) {
    case "single_choice":
      await card.getByRole("radio").nth(q.answer).click();
      break;
    case "true_false":
      await card.getByRole("radio").nth(q.answer ? 0 : 1).click();
      break;
    case "multi_choice":
      for (const i of q.answers) await card.getByRole("checkbox").nth(i).click();
      break;
    case "fill_blank":
      await card.getByLabel("Điền vào chỗ trống").fill(q.accepted[0]);
      break;
    case "word_bank_fill":
      await card.getByTestId("word-bank").getByRole("button").nth(q.answer).click();
      break;
    case "reorder":
      for (const token of q.accepted[0])
        await card.getByTestId("reorder-remaining").getByRole("button", { name: token, exact: true }).first().click();
      break;
    case "reading_passage":
    case "listening_group":
      for (const [k, s] of q.questions.entries())
        await card.getByRole("radiogroup").nth(k).getByRole("radio").nth(s.answer).click();
      break;
    case "passage_sentence_fill":
      for (const [i, a] of q.answers.entries()) await card.getByLabel(`Chỗ trống ${i + 1}`).selectOption(String(a));
      break;
    default:
      throw new Error(`Loại câu chưa hỗ trợ trong test: ${q.type}`);
  }
}

/** Chờ phần bài học hiện ra (sau khi kiểm tra khóa bài ở trình duyệt). */
export async function waitLessonReady(page: Page) {
  await expect(page.getByRole("navigation", { name: "Các bước của bài" })).toBeVisible();
}
