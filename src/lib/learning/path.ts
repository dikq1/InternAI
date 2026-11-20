/**
 * Personalized 4-week learning path.
 *
 * Inputs: missing skills (required first), the student's self-assessed level
 * per skill and weekly study time. Output: lessons spread over weeks 1–3 by
 * capacity, week 4 for review and a mock interview. Skills that do not fit
 * are reported in `deferred` instead of overloading the plan.
 */
import { canonicalSkill } from "../skills/taxonomy";
import type { Locale } from "../types";
import { lessonsForSkill } from "./content";
import type { KnowledgeLevel, LearningPath, PathLessonRef, PathSkill, PathWeek } from "./types";

/** Hours one lesson takes: reading + exercise + quiz. */
export const HOURS_PER_LESSON = 2;
export const PATH_WEEKS = 4;
/** Hours reserved in the last week for review and the mock interview. */
export const REVIEW_HOURS = 2;

export interface PathInput {
  id: string;
  internshipId: string;
  targetTitle: string;
  missingRequired: string[];
  missingPreferred: string[];
  levels: Record<string, KnowledgeLevel>;
  hoursPerWeek: number;
  locale: Locale;
  createdAt?: string;
}

export function lessonsPerWeek(hoursPerWeek: number): number {
  return Math.max(1, Math.floor(hoursPerWeek / HOURS_PER_LESSON));
}

export function generateLearningPath(input: PathInput): LearningPath {
  const hours = Math.min(60, Math.max(1, Math.round(input.hoursPerWeek)));
  const perWeek = lessonsPerWeek(hours);
  const seen = new Set<string>();
  const skills: PathSkill[] = [];
  for (const [list, required] of [
    [input.missingRequired, true],
    [input.missingPreferred, false],
  ] as const) {
    for (const raw of list) {
      const skill = canonicalSkill(raw);
      if (seen.has(skill.toLowerCase())) continue;
      seen.add(skill.toLowerCase());
      skills.push({ skill, required, level: input.levels[skill] ?? input.levels[raw] ?? "none" });
    }
  }

  // weeks 1–3 are for lessons; week 4 keeps room for review + interview
  const lastWeekLessons = Math.max(0, Math.floor((hours - REVIEW_HOURS) / HOURS_PER_LESSON));
  const capacity = perWeek * (PATH_WEEKS - 1) + lastWeekLessons;

  const queue: Omit<PathLessonRef, "week">[] = [];
  const deferred: string[] = [];
  for (const s of skills) {
    const lessons = lessonsForSkill(s.skill, s.level, input.locale).map((l) => ({ ...l, required: s.required }));
    if (queue.length + lessons.length <= capacity) queue.push(...lessons);
    else if (s.required && queue.length < capacity) {
      // required skills get at least their first lessons; the rest is deferred
      queue.push(...lessons.slice(0, capacity - queue.length));
      deferred.push(s.skill);
    } else deferred.push(s.skill);
  }

  const lessons: PathLessonRef[] = [];
  const weeks: PathWeek[] = [];
  let cursor = 0;
  for (let w = 1; w <= PATH_WEEKS; w++) {
    const last = w === PATH_WEEKS;
    // spread lessons evenly over weeks 1–3 (no cramming into week 1);
    // week 4 only takes what did not fit before it
    const remaining = queue.length - cursor;
    const lessonWeeksLeft = PATH_WEEKS - w;
    const take = last ? lastWeekLessons : Math.min(perWeek, Math.ceil(remaining / lessonWeeksLeft));
    const slice = queue.slice(cursor, cursor + take).map((l) => ({ ...l, week: w }));
    cursor += slice.length;
    lessons.push(...slice);
    weeks.push({
      week: w,
      focus: [...new Set(slice.map((l) => l.skill))],
      lessonIds: slice.map((l) => l.id),
      hours: slice.length * HOURS_PER_LESSON + (last ? REVIEW_HOURS : 0),
      milestone: last ? "review_interview" : "lessons",
    });
  }

  return {
    id: input.id,
    internshipId: input.internshipId,
    targetTitle: input.targetTitle,
    hoursPerWeek: hours,
    skills,
    weeks,
    lessons,
    deferred: [...new Set(deferred)],
    createdAt: input.createdAt ?? new Date().toISOString(),
    status: "active",
  };
}

/** The lesson after `lessonId` in the path, if any. */
export function nextInPath(path: LearningPath, lessonId: string): PathLessonRef | null {
  const i = path.lessons.findIndex((l) => l.id === lessonId);
  return i >= 0 ? (path.lessons[i + 1] ?? null) : null;
}
