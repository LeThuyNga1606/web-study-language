import { z } from "zod";

/**
 * Schema cho TẤT CẢ loại câu hỏi (plan.md F07).
 * Mọi câu chấm được đều bắt buộc có `explanation` + ít nhất 1 `theoryTags`
 * để phần giải thích lỗi trỏ đúng về lý thuyết (nguyên tắc #7).
 */

export const QUESTION_TYPES = [
  "single_choice",
  "multi_choice",
  "true_false",
  "fill_blank",
  "word_bank_fill",
  "passage_sentence_fill",
  "reading_passage",
  "listening_group",
  "sentence_with_word",
  "reorder",
  "short_writing",
  "letter",
  "essay",
  "repeat_after",
  "picture_talk",
  "open_speaking",
] as const;

export const QuestionTypeSchema = z.enum(QUESTION_TYPES);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const SkillSchema = z.enum([
  "listening",
  "reading",
  "writing",
  "speaking",
  "grammar",
  "vocabulary",
]);

const TheoryTags = z.array(z.string().min(1)).min(1, "Cần ít nhất 1 tag lý thuyết");

const Base = z.object({
  id: z.string().min(1),
  difficulty: z.int().min(1).max(5).default(3),
  skill: SkillSchema,
  examPart: z.string().optional(), // ví dụ "vstep.listening.P1", "hsk4.reading.R3"
});

/** Phần chấm & giải thích của một câu khách quan. */
const Graded = {
  explanation: z.string().min(1),
  theoryTags: TheoryTags,
};

const Options = z.array(z.string().min(1)).min(2).max(6);

/** Câu chọn 1 đáp án — dùng độc lập hoặc làm câu con trong bài đọc/bài nghe. */
export const SingleChoiceSchema = Base.extend({
  type: z.literal("single_choice"),
  prompt: z.string().min(1),
  options: Options,
  answer: z.int().min(0),
  optionNotes: z.record(z.string(), z.string()).optional(), // giải thích vì sao phương án sai
  ...Graded,
}).refine((q) => q.answer < q.options.length, {
  message: "answer vượt quá số phương án",
  path: ["answer"],
});

/** Câu con trong nhóm (đọc/nghe/điền câu) — không cần skill riêng. */
export const SubQuestionSchema = z
  .object({
    id: z.string().min(1),
    prompt: z.string().min(1),
    options: Options,
    answer: z.int().min(0),
    optionNotes: z.record(z.string(), z.string()).optional(),
    ...Graded,
  })
  .refine((q) => q.answer < q.options.length, {
    message: "answer vượt quá số phương án",
    path: ["answer"],
  });

const MultiChoiceSchema = Base.extend({
  type: z.literal("multi_choice"),
  prompt: z.string().min(1),
  options: Options,
  answers: z.array(z.int().min(0)).min(1),
  ...Graded,
}).refine((q) => q.answers.every((a) => a < q.options.length), {
  message: "answers có chỉ số vượt quá số phương án",
  path: ["answers"],
});

const TrueFalseSchema = Base.extend({
  type: z.literal("true_false"),
  statement: z.string().min(1),
  answer: z.boolean(),
  ...Graded,
});

const FillBlankSchema = Base.extend({
  type: z.literal("fill_blank"),
  prompt: z.string().includes("___", { message: "prompt phải có chỗ trống ___" }),
  accepted: z.array(z.string().min(1)).min(1), // các đáp án được chấp nhận
  ...Graded,
});

const WordBankFillSchema = Base.extend({
  type: z.literal("word_bank_fill"),
  bank: z.array(z.string().min(1)).min(2),
  prompt: z.string().includes("___", { message: "prompt phải có chỗ trống ___" }),
  answer: z.int().min(0),
  ...Graded,
}).refine((q) => q.answer < q.bank.length, { message: "answer vượt quá ngân hàng từ", path: ["answer"] });

const PassageSentenceFillSchema = Base.extend({
  type: z.literal("passage_sentence_fill"),
  passage: z.string().min(1), // chỗ trống đánh dấu [1], [2]… theo thứ tự
  options: z.array(z.string().min(1)).min(2),
  answers: z.array(z.int().min(0)).min(1), // answers[i] = phương án đúng cho chỗ trống [i+1]
  ...Graded,
})
  .refine((q) => q.answers.every((a) => a < q.options.length), {
    message: "answers có chỉ số vượt quá số phương án",
    path: ["answers"],
  })
  .refine((q) => q.answers.every((_, i) => q.passage.includes(`[${i + 1}]`)), {
    message: "passage phải có đủ các chỗ trống [1], [2]… tương ứng answers",
    path: ["passage"],
  });

const ReadingPassageSchema = Base.extend({
  type: z.literal("reading_passage"),
  title: z.string().optional(),
  passage: z.string().min(1),
  questions: z.array(SubQuestionSchema).min(1),
});

const ListeningGroupSchema = Base.extend({
  type: z.literal("listening_group"),
  audio: z.string().min(1), // đường dẫn trong content/<khóa>/media
  transcript: z.string().min(1),
  plays: z.int().min(1).max(3).default(1),
  questions: z.array(SubQuestionSchema).min(1),
});

const SentenceWithWordSchema = Base.extend({
  type: z.literal("sentence_with_word"),
  word: z.string().min(1),
  image: z.string().optional(), // đường dẫn trong public/, vd. "images/hsk4/m1-w65.svg"
  imageAlt: z.string().optional(), // mô tả tranh (cho AI chấm và trình đọc màn hình)
  sampleAnswers: z.array(z.string().min(1)).min(1),
  ...Graded,
});

const ReorderSchema = Base.extend({
  type: z.literal("reorder"),
  tokens: z.array(z.string().min(1)).min(2),
  accepted: z.array(z.array(z.string().min(1))).min(1), // các thứ tự đúng
  ...Graded,
}).refine(
  (q) => q.accepted.every((a) => a.length === q.tokens.length && [...a].sort().join("\u0000") === [...q.tokens].sort().join("\u0000")),
  { message: "mỗi thứ tự trong accepted phải dùng đúng & đủ các tokens", path: ["accepted"] },
);

const ModelAnswer = z.object({
  band: z.number().min(0).max(10), // mức điểm ước tính của bài mẫu
  text: z.string().min(1),
  notes: z.string().optional(), // vì sao được mức điểm này
});

const ShortWritingSchema = Base.extend({
  type: z.literal("short_writing"),
  prompt: z.string().min(1),
  minWords: z.int().positive().optional(),
  minChars: z.int().positive().optional(),
  requiredPoints: z.array(z.string()).default([]),
  modelAnswers: z.array(ModelAnswer).default([]),
  theoryTags: TheoryTags,
});

export const LetterTypeSchema = z.enum([
  "complaint",
  "request_info",
  "application",
  "suggestion",
  "advice",
  "invitation",
  "apology",
  "thanks",
  "narrative",
]);

export const EssayTypeSchema = z.enum([
  "opinion",
  "discussion",
  "advantages_disadvantages",
  "problem_solution",
  "two_part",
]);

const LetterSchema = Base.extend({
  type: z.literal("letter"),
  task: z.literal(1),
  letterType: LetterTypeSchema,
  register: z.enum(["formal", "informal"]),
  prompt: z.string().min(1),
  minWords: z.int().positive().default(120),
  requiredPoints: z.array(z.string().min(1)).min(1),
  modelAnswers: z.array(ModelAnswer).default([]),
  theoryTags: TheoryTags,
});

const EssaySchema = Base.extend({
  type: z.literal("essay"),
  task: z.literal(2),
  essayType: EssayTypeSchema,
  prompt: z.string().min(1),
  minWords: z.int().positive().default(250),
  requiredPoints: z.array(z.string().min(1)).min(1),
  modelAnswers: z.array(ModelAnswer).default([]),
  theoryTags: TheoryTags,
});

const RepeatAfterSchema = Base.extend({
  type: z.literal("repeat_after"),
  audio: z.string().min(1),
  text: z.string().min(1),
  pinyin: z.string().optional(),
  theoryTags: z.array(z.string()).default([]),
});

const PictureTalkSchema = Base.extend({
  type: z.literal("picture_talk"),
  image: z.string().min(1),
  imageAlt: z.string().min(1), // mô tả tranh (cho AI chấm và trình đọc màn hình)
  prompt: z.string().optional(),
  prepSeconds: z.int().min(0).default(0),
  speakSeconds: z.int().positive(),
  outline: z.array(z.string()).default([]),
  sampleAnswer: z.string().optional(),
  sampleNotes: z.string().optional(),
  theoryTags: z.array(z.string()).default([]),
});

const OpenSpeakingSchema = Base.extend({
  type: z.literal("open_speaking"),
  prompt: z.string().min(1),
  cues: z.array(z.string()).default([]), // câu hỏi phụ / các phương án (Part 2) / sơ đồ ý (Part 3)
  prepSeconds: z.int().min(0).default(0),
  speakSeconds: z.int().positive(),
  followUps: z.array(z.string()).default([]), // câu hỏi mở rộng giám khảo hỏi thêm (Part 3)
  outline: z.array(z.string()).default([]), // dàn ý gợi ý (tiếng Việt)
  sampleAnswer: z.string().optional(), // câu trả lời mẫu (ngôn ngữ đích)
  sampleNotes: z.string().optional(), // vì sao câu mẫu tốt (tiếng Việt)
  theoryTags: z.array(z.string()).default([]),
});

export const QuestionSchema = z.discriminatedUnion("type", [
  SingleChoiceSchema,
  MultiChoiceSchema,
  TrueFalseSchema,
  FillBlankSchema,
  WordBankFillSchema,
  PassageSentenceFillSchema,
  ReadingPassageSchema,
  ListeningGroupSchema,
  SentenceWithWordSchema,
  ReorderSchema,
  ShortWritingSchema,
  LetterSchema,
  EssaySchema,
  RepeatAfterSchema,
  PictureTalkSchema,
  OpenSpeakingSchema,
]);

export type Question = z.infer<typeof QuestionSchema>;
