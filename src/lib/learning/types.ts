/**
 * Domain types for the learning & interview system.
 * Kept in the learning module (not lib/types.ts) so this feature does not
 * touch the shared contracts.
 */
import type { Locale } from "../types";

/** Where content came from. "demo" = scripted / deterministic, never shown as live AI. */
export type ContentEngine = "gemini" | "demo";
/** "outline" = template lesson without full teaching content (no AI, no curated material). */
export type LessonEngine = ContentEngine | "outline";

export type KnowledgeLevel = "none" | "basic" | "some";

/** A transparent rubric item: met when the answer mentions any of the keywords. */
export interface Criterion {
  label: string;
  keywords: string[];
}

export interface CodeExample {
  title: string;
  language: string;
  code: string;
  explanation: string;
}

export interface Exercise {
  prompt: string;
  /** Ordered from gentle to specific; the tutor reveals them one by one. */
  hints: string[];
  solution: string;
  criteria: Criterion[];
}

interface QuestionBase {
  id: string;
  /** Topic used for mastery tracking and adaptive review. */
  topic: string;
  prompt: string;
  explanation: string;
}

export interface McqQuestion extends QuestionBase {
  type: "mcq";
  options: string[];
  correctIndex: number;
}

export interface ScenarioQuestion extends QuestionBase {
  type: "scenario";
  scenario: string;
  options: string[];
  correctIndex: number;
}

/** Open answer, checked against a visible rubric. Formative only — never counted as objective score. */
export interface ShortQuestion extends QuestionBase {
  type: "short";
  criteria: Criterion[];
  /** How many criteria a complete answer covers. */
  minCriteria: number;
  sampleAnswer: string;
}

export type QuizQuestion = McqQuestion | ScenarioQuestion | ShortQuestion;

export interface Resource {
  title: string;
  url: string;
}

export interface Lesson {
  id: string;
  skill: string;
  topic: string;
  title: string;
  locale: Locale;
  level: KnowledgeLevel;
  objectives: string[];
  /** Paragraphs. */
  explanation: string[];
  /** Alternative, simpler explanation used by adaptive review. */
  simpler: string;
  codeExamples: CodeExample[];
  exercise: Exercise | null;
  takeaways: string[];
  quiz: QuizQuestion[];
  /** Extra practice questions for weak topics (adaptive review). */
  extraPractice: QuizQuestion[];
  next: { lessonId: string | null; title: string } | null;
  /** Verified resources only (lib/roadmap/resources.ts). */
  resources: Resource[];
  engine: LessonEngine;
}

/* ---------------- Learning path ---------------- */

export interface PathSkill {
  skill: string;
  required: boolean;
  level: KnowledgeLevel;
}

export interface PathLessonRef {
  id: string;
  skill: string;
  topic: string;
  title: string;
  week: number;
  required: boolean;
}

export interface PathWeek {
  week: number;
  /** Skills focused on this week. */
  focus: string[];
  lessonIds: string[];
  /** Estimated hours of the planned activities. */
  hours: number;
  /** Final week: review + mock interview. */
  milestone: "lessons" | "review_interview";
}

export interface LearningPath {
  id: string;
  internshipId: string;
  targetTitle: string;
  hoursPerWeek: number;
  skills: PathSkill[];
  weeks: PathWeek[];
  lessons: PathLessonRef[];
  /** Skills that did not fit into the available time. */
  deferred: string[];
  createdAt: string;
  status: "active" | "archived";
}

/* ---------------- Progress ---------------- */

export interface LessonProgress {
  lessonId: string;
  skill: string;
  startedAt: string;
  exerciseSubmitted: boolean;
  completedAt: string | null;
}

export interface QuizAnswerRecord {
  questionId: string;
  topic: string;
  type: QuizQuestion["type"];
  given: number | string;
  /** null for open answers (formative, not objectively scored). */
  correct: boolean | null;
  criteriaMet?: string[];
}

export interface QuizAttempt {
  id: string;
  lessonId: string;
  skill: string;
  createdAt: string;
  answers: QuizAnswerRecord[];
  objective: { correct: number; total: number };
  engine: LessonEngine;
}

export interface ChatMessage {
  role: "user" | "tutor";
  text: string;
  /** Tutor action that produced/started this message (hints are counted). */
  kind?: "ask" | "hint" | "check" | "simpler" | "harder" | "example" | "solution";
  engine?: ContentEngine;
  at: string;
}

/* ---------------- Interview ---------------- */

export interface InterviewQuestion {
  id: string;
  kind: "technical" | "behavioral";
  skill: string | null;
  topic: string;
  difficulty: 1 | 2 | 3;
  text: string;
  concepts: Criterion[];
  followUp?: string;
}

export interface AnswerEvaluation {
  /** 0 = off-topic/empty, 1 = partial, 2 = good, 3 = strong. */
  score: 0 | 1 | 2 | 3;
  covered: string[];
  missing: string[];
  feedback: string;
}

export interface InterviewTurn {
  question: InterviewQuestion;
  isFollowUp: boolean;
  answer: string;
  evaluation: AnswerEvaluation;
  engine: ContentEngine;
}

export interface InterviewSummary {
  strong: string[];
  improve: string[];
  missingConcepts: string[];
  recommendedLessons: { id: string; title: string }[];
  nextPractice: string;
  averageScore: number;
}

export interface InterviewSession {
  id: string;
  internshipId: string;
  targetTitle: string;
  startedAt: string;
  finishedAt: string | null;
  engine: ContentEngine;
  plan: InterviewQuestion[];
  turns: InterviewTurn[];
  summary: InterviewSummary | null;
}

/* ---------------- Persisted state ---------------- */

export interface LearningState {
  v: 1;
  paths: LearningPath[];
  /** Generated lesson cache keyed by `${lessonId}:${locale}`. */
  lessons: Record<string, Lesson>;
  progress: Record<string, LessonProgress>;
  chats: Record<string, ChatMessage[]>;
  quizAttempts: QuizAttempt[];
  interviews: InterviewSession[];
}

export const EMPTY_LEARNING: LearningState = { v: 1, paths: [], lessons: {}, progress: {}, chats: {}, quizAttempts: [], interviews: [] };

/** How strongly a skill is evidenced. Never a professional certification. */
export type SkillEvidence = "self_reported" | "practiced" | "demonstrated";
