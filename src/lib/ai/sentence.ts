/** Yêu cầu chấm AI cho câu "看图，用词造句" (HSK 4). AI không thấy tranh nên gửi kèm mô tả tranh. */
export function sentenceRequest(task: { word: string; imageAlt?: string; sampleAnswers: string[] }) {
  return {
    kind: "sentence_with_word" as const,
    prompt: `看图，用词造句。\n词语: ${task.word}${task.imageAlt ? `\n图片内容: ${task.imageAlt}` : ""}`,
    requiredPoints: [`Dùng đúng từ "${task.word}"`, "Là MỘT câu hoàn chỉnh, đúng ngữ pháp", "Nội dung phù hợp với tranh"],
    mustUse: [task.word],
    anchors: task.sampleAnswers.slice(0, 2).map((text) => ({ band: 9, text })),
  };
}
