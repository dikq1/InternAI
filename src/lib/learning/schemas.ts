/** Request validation for the learning API routes. */
import { z } from "zod";

const locale = z.enum(["ru", "kk", "en"]);
const level = z.enum(["none", "basic", "some"]);
const s = (max: number) => z.string().max(max);
const criterion = z.object({ label: s(200), keywords: z.array(s(80)).max(20) });

const question = z.discriminatedUnion("type", [
  z.object({ id: s(80), type: z.literal("mcq"), topic: s(80), prompt: s(600), explanation: s(900), options: z.array(s(300)).max(5), correctIndex: z.number().int() }),
  z.object({ id: s(80), type: z.literal("scenario"), topic: s(80), prompt: s(600), explanation: s(900), scenario: s(900), options: z.array(s(300)).max(5), correctIndex: z.number().int() }),
  z.object({ id: s(80), type: z.literal("short"), topic: s(80), prompt: s(600), explanation: s(900), criteria: z.array(criterion).max(6), minCriteria: z.number().int(), sampleAnswer: s(900) }),
]);

/** The lesson the tutor is grounded in (sent by the client, bounded in size). */
export const lessonSchema = z.object({
  id: s(80),
  skill: s(60),
  topic: s(80),
  title: s(200),
  locale,
  level,
  objectives: z.array(s(300)).max(8),
  explanation: z.array(s(2000)).max(10),
  simpler: s(1500),
  codeExamples: z.array(z.object({ title: s(150), language: s(30), code: s(2500), explanation: s(700) })).max(4),
  exercise: z.object({ prompt: s(1000), hints: z.array(s(500)).max(5), solution: s(2500), criteria: z.array(criterion).max(8) }).nullable(),
  takeaways: z.array(s(400)).max(8),
  quiz: z.array(question).max(6),
  extraPractice: z.array(question).max(4),
  next: z.object({ lessonId: s(80).nullable(), title: s(200) }).nullable(),
  resources: z.array(z.object({ title: s(200), url: s(500) })).max(6),
  engine: z.enum(["gemini", "demo", "outline"]),
});

export const lessonRequestSchema = z.object({
  lessonId: z.string().regex(/^[\p{L}\p{N}-]{1,80}$/u),
  skill: s(60).min(1),
  topic: s(80),
  title: s(200).min(1),
  level,
  targetTitle: s(200),
  locale,
  next: z.object({ lessonId: s(80).nullable(), title: s(200) }).nullable(),
});

export const tutorRequestSchema = z.object({
  lesson: lessonSchema,
  mode: z.enum(["ask", "hint", "check", "simpler", "harder", "example", "solution"]),
  message: s(2000),
  hintIndex: z.number().int().min(0).max(10),
  history: z.array(z.object({ role: z.enum(["user", "tutor"]), text: s(3000) })).max(12),
  locale,
});

export const feedbackRequestSchema = z.object({
  question: z.object({ id: s(80), type: z.literal("short"), topic: s(80), prompt: s(600), explanation: s(900), criteria: z.array(criterion).min(1).max(6), minCriteria: z.number().int(), sampleAnswer: s(900) }),
  answer: s(2000),
  locale,
});

const interviewQuestion = z.object({
  id: s(80),
  kind: z.enum(["technical", "behavioral"]),
  skill: s(60).nullable(),
  topic: s(80),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  text: s(600),
  concepts: z.array(criterion).min(1).max(6),
  followUp: s(500).optional(),
});

export const interviewRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("plan"),
    locale,
    position: s(200),
    requiredSkills: z.array(s(60)).max(30),
    preferredSkills: z.array(s(60)).max(30),
    focusSkills: z.array(s(60)).max(10),
    responsibilities: z.array(s(400)).max(30),
  }),
  z.object({ action: z.literal("evaluate"), locale, question: interviewQuestion, answer: s(4000) }),
]);
