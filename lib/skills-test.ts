import { z } from "zod";

export const QUESTION_COUNT = 8;
export const MIN_GAP_QUESTIONS = 4;

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");
const distinct = (texts: string[]) => new Set(texts.map(normalize)).size === texts.length;
const text = z.string().trim().min(1);

const questionSchema = z.object({
  topic: text,
  focus: z.enum(["gap", "must-have"]),
  question: text,
  options: z.array(text).length(4).refine(distinct, "Options must be distinct"),
  correctIndex: z.number().int().min(0).max(3),
  explanation: text,
});

export const skillsTestSchema = z.object({
  questions: z
    .array(questionSchema)
    .length(QUESTION_COUNT)
    .refine((questions) => distinct(questions.map((q) => q.question)), "Duplicate questions")
    .refine(
      (questions) => questions.filter((q) => q.focus === "gap").length >= MIN_GAP_QUESTIONS,
      "Too few gap questions",
    ),
});

export type Question = z.infer<typeof questionSchema>;

const MAX_LENGTH_RATIO = 1.5;
const MAX_LONG_ANSWERS = 2;

/** True when the correct option is so much longer than the others, too often, that length gives it away. */
export function lengthGivesAway(questions: Question[]): boolean {
  const long = questions.filter(({ options, correctIndex }) => {
    const wrong = options.filter((_, i) => i !== correctIndex).map((option) => option.length);
    return options[correctIndex].length > MAX_LENGTH_RATIO * Math.max(...wrong);
  });
  return long.length > MAX_LONG_ANSWERS;
}
