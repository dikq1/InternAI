/**
 * Progress analytics: topic mastery, skill evidence, adaptive review and the
 * next recommended lesson. Pure functions over the persisted LearningState.
 *
 * Evidence levels are deliberately conservative: one AI-generated quiz never
 * marks a professional skill as demonstrated, and nothing here is a
 * certification of proficiency.
 */
import { canonicalSkill } from "../skills/taxonomy";
import type { StudentProfile } from "../types";
import type { InterviewSession, LearningPath, LearningState, LessonProgress, PathLessonRef, QuizAttempt, SkillEvidence } from "./types";

/** Objective accuracy needed for an attempt to count as evidence. */
export const PASS_RATIO = 0.8;
/** Mistakes on one topic before it is flagged as weak. */
export const WEAK_TOPIC_MISTAKES = 2;

export function attemptRatio(a: QuizAttempt): number {
  return a.objective.total ? a.objective.correct / a.objective.total : 0;
}

export function isLessonCompleted(p: LessonProgress | undefined): boolean {
  return !!p?.completedAt;
}

/* ---------------- topic mastery ---------------- */

export interface TopicStat {
  topic: string;
  skill: string;
  correct: number;
  incorrect: number;
  /** Result of the most recent objective answer on this topic. */
  lastCorrect: boolean;
}

export function topicStats(attempts: QuizAttempt[]): TopicStat[] {
  const map = new Map<string, TopicStat>();
  const ordered = [...attempts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const a of ordered) {
    for (const ans of a.answers) {
      if (ans.correct === null) continue;
      const key = `${a.skill}::${ans.topic}`;
      const s = map.get(key) ?? { topic: ans.topic, skill: a.skill, correct: 0, incorrect: 0, lastCorrect: false };
      if (ans.correct) s.correct++;
      else s.incorrect++;
      s.lastCorrect = ans.correct;
      map.set(key, s);
    }
  }
  return [...map.values()];
}

/**
 * Weak topics: repeated mistakes and the latest answer was still wrong.
 * A topic recovers as soon as the student answers it correctly again.
 */
export function weakTopics(attempts: QuizAttempt[], skill?: string): TopicStat[] {
  return topicStats(attempts).filter((s) => s.incorrect >= WEAK_TOPIC_MISTAKES && !s.lastCorrect && (!skill || s.skill === skill));
}

/** Adaptive review is recommended before moving on from this lesson. */
export function needsReview(state: LearningState, lessonId: string): { review: boolean; topics: string[] } {
  const attempts = state.quizAttempts.filter((a) => a.lessonId === lessonId);
  if (!attempts.length) return { review: false, topics: [] };
  const weak = weakTopics(attempts).map((t) => t.topic);
  const latest = attempts.reduce((a, b) => (a.createdAt > b.createdAt ? a : b));
  const lowLatest = latest.objective.total > 0 && attemptRatio(latest) < 0.6;
  return { review: weak.length > 0 || lowLatest, topics: weak };
}

/* ---------------- skill evidence ---------------- */

export interface SkillEvidenceInfo {
  skill: string;
  levels: SkillEvidence[];
  completedLessons: number;
  passedAttempts: number;
  interviewScore: number | null;
}

/** Best interview score (0–3) on technical questions for this skill. */
function interviewScoreFor(sessions: InterviewSession[], skill: string): number | null {
  const scores = sessions.flatMap((s) => s.turns.filter((t) => t.question.kind === "technical" && t.question.skill && canonicalSkill(t.question.skill) === skill).map((t) => t.evaluation.score));
  return scores.length ? Math.max(...scores) : null;
}

/**
 * - self_reported: listed in the profile.
 * - practiced: at least one lesson completed (exercise submitted + quiz taken).
 * - demonstrated: passed (≥80% objective) quizzes from at least two different
 *   lessons, or one passed quiz plus a strong (≥2/3) interview answer.
 *   Even then the UI calls it "demonstrated in practice tasks", not mastered.
 */
export function skillEvidence(skill: string, state: LearningState, profile: Pick<StudentProfile, "technicalSkills"> | null): SkillEvidenceInfo {
  const name = canonicalSkill(skill);
  const levels: SkillEvidence[] = [];
  if (profile?.technicalSkills.some((s) => canonicalSkill(s) === name)) levels.push("self_reported");
  const completed = Object.values(state.progress).filter((p) => canonicalSkill(p.skill) === name && isLessonCompleted(p));
  if (completed.length) levels.push("practiced");
  const passed = state.quizAttempts.filter((a) => canonicalSkill(a.skill) === name && a.objective.total >= 3 && attemptRatio(a) >= PASS_RATIO);
  const passedLessons = new Set(passed.map((a) => a.lessonId));
  const iv = interviewScoreFor(state.interviews, name);
  if (passedLessons.size >= 2 || (passedLessons.size >= 1 && iv !== null && iv >= 2)) levels.push("demonstrated");
  return { skill: name, levels, completedLessons: completed.length, passedAttempts: passed.length, interviewScore: iv };
}

/** Every skill the student has any evidence for, plus the skills in active paths. */
export function trackedSkills(state: LearningState, profile: Pick<StudentProfile, "technicalSkills"> | null): string[] {
  const set = new Set<string>();
  for (const p of state.paths.filter((x) => x.status === "active")) for (const s of p.skills) set.add(canonicalSkill(s.skill));
  for (const p of Object.values(state.progress)) set.add(canonicalSkill(p.skill));
  for (const a of state.quizAttempts) set.add(canonicalSkill(a.skill));
  for (const s of profile?.technicalSkills ?? []) set.add(canonicalSkill(s));
  return [...set];
}

/* ---------------- path progress & next lesson ---------------- */

export function pathProgress(path: LearningPath, state: LearningState): { done: number; total: number; percent: number } {
  const total = path.lessons.length;
  const done = path.lessons.filter((l) => isLessonCompleted(state.progress[l.id])).length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * Next lesson: a lesson that needs review comes first, then the first
 * not-yet-completed lesson of the most recent active path.
 */
export function nextRecommendedLesson(state: LearningState): { path: LearningPath; lesson: PathLessonRef; reason: "review" | "next" } | null {
  const active = state.paths.filter((p) => p.status === "active").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const path of active) {
    for (const l of path.lessons) if (isLessonCompleted(state.progress[l.id]) && needsReview(state, l.id).review) return { path, lesson: l, reason: "review" };
    const next = path.lessons.find((l) => !isLessonCompleted(state.progress[l.id]));
    if (next) return { path, lesson: next, reason: "next" };
  }
  return null;
}

/** Find a lesson reference by id across all paths. */
export function findLessonRef(state: LearningState, lessonId: string): { path: LearningPath; ref: PathLessonRef } | null {
  for (const path of state.paths) {
    const ref = path.lessons.find((l) => l.id === lessonId);
    if (ref) return { path, ref };
  }
  return null;
}
