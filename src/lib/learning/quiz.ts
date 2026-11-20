/**
 * Quiz validation and scoring.
 *
 * - Multiple-choice and scenario questions are scored objectively.
 * - Short answers are checked against a visible rubric. The result is
 *   formative feedback and is never counted in the objective score.
 */
import type { Criterion, QuizAnswerRecord, QuizQuestion } from "./types";

const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;
const LOCAL_RE = /^(?:https?:\/\/)?(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?:[:/]|$)/i;
/** Any non-local URL (local addresses like http://localhost:8080 are not references). */
export function hasExternalUrl(text: string): boolean {
  return (text.match(URL_RE) ?? []).some((u) => !LOCAL_RE.test(u));
}

export function normalizeAnswer(s: string): string {
  return ` ${s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim()} `;
}

/** Rubric check: a criterion is met when the answer contains any of its keywords. */
export function criteriaMet(answer: string, criteria: Criterion[]): string[] {
  const a = normalizeAnswer(answer);
  return criteria.filter((c) => c.keywords.some((k) => k.trim() && a.includes(k.toLowerCase().replace(/ё/g, "е")))).map((c) => c.label);
}

export type QuestionIssue = "too_few_options" | "duplicate_options" | "bad_answer_index" | "missing_text" | "contains_url" | "no_criteria" | "bad_min_criteria";

/** Structural checks for a question (used on AI output before it is shown). */
export function questionIssues(q: QuizQuestion): QuestionIssue[] {
  const issues: QuestionIssue[] = [];
  const texts = [q.prompt, q.explanation, q.topic, ...(q.type === "short" ? [q.sampleAnswer, ...q.criteria.map((c) => c.label)] : q.options), ...(q.type === "scenario" ? [q.scenario] : [])];
  if (!q.prompt.trim() || !q.explanation.trim() || (q.type === "scenario" && !q.scenario.trim())) issues.push("missing_text");
  if (texts.some(hasExternalUrl)) issues.push("contains_url");
  if (q.type === "short") {
    if (!q.criteria.length || q.criteria.some((c) => !c.keywords.some((k) => k.trim()))) issues.push("no_criteria");
    if (q.minCriteria < 1 || q.minCriteria > q.criteria.length) issues.push("bad_min_criteria");
  } else {
    if (q.options.length < 3 || q.options.length > 5) issues.push("too_few_options");
    const norm = q.options.map((o) => o.trim().toLowerCase());
    if (new Set(norm).size !== norm.length || norm.some((o) => !o)) issues.push("duplicate_options");
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.options.length) issues.push("bad_answer_index");
  }
  return issues;
}

/**
 * A quiz is accepted only if it has exactly `size` valid questions with
 * unique ids and covers all three question types.
 */
export function validateQuiz(questions: QuizQuestion[], size = 5): { ok: boolean; reason?: string } {
  if (questions.length !== size) return { ok: false, reason: "wrong_size" };
  if (new Set(questions.map((q) => q.id)).size !== questions.length) return { ok: false, reason: "duplicate_ids" };
  for (const q of questions) if (questionIssues(q).length) return { ok: false, reason: `invalid_${q.id}` };
  const types = new Set(questions.map((q) => q.type));
  if (!types.has("mcq") || !types.has("scenario") || !types.has("short")) return { ok: false, reason: "missing_type" };
  return { ok: true };
}

export type QuizResponse = number | string | undefined;

export function gradeQuestion(q: QuizQuestion, given: QuizResponse): QuizAnswerRecord {
  if (q.type === "short") {
    const text = typeof given === "string" ? given : "";
    return { questionId: q.id, topic: q.topic, type: q.type, given: text, correct: null, criteriaMet: criteriaMet(text, q.criteria) };
  }
  const idx = typeof given === "number" ? given : -1;
  return { questionId: q.id, topic: q.topic, type: q.type, given: idx, correct: idx === q.correctIndex };
}

export function gradeQuiz(questions: QuizQuestion[], responses: Record<string, QuizResponse>): { answers: QuizAnswerRecord[]; objective: { correct: number; total: number } } {
  const answers = questions.map((q) => gradeQuestion(q, responses[q.id]));
  const objective = answers.filter((a) => a.correct !== null);
  return { answers, objective: { correct: objective.filter((a) => a.correct).length, total: objective.length } };
}

/** Whether every question has a response (short answers need a few words). */
export function isQuizComplete(questions: QuizQuestion[], responses: Record<string, QuizResponse>): boolean {
  return questions.every((q) => {
    const r = responses[q.id];
    return q.type === "short" ? typeof r === "string" && r.trim().length >= 3 : typeof r === "number";
  });
}
