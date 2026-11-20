/**
 * What-If simulator: how would the compatibility score change if the
 * student had a skill? Strictly separates
 *   - hypothetical acquisition (a "what if" score),
 *   - actual completed learning activities,
 *   - skills demonstrated in assessments.
 * Only self-reported profile skills ever feed the real match score.
 */
import { matchInternship } from "../matching/engine";
import { canonicalSkill } from "../skills/taxonomy";
import type { Internship, StudentProfile } from "../types";
import { skillEvidence } from "./progress";
import type { LearningState, SkillEvidence } from "./types";

export interface WhatIfRow {
  skill: string;
  required: boolean;
  /** Score if the student had only this extra skill. */
  hypotheticalScore: number;
  /** Learning actually completed for this skill. */
  completedLessons: number;
  evidence: SkillEvidence[];
}

export interface WhatIfResult {
  currentScore: number;
  /** Score if every missing skill below were acquired. */
  allSkillsScore: number;
  rows: WhatIfRow[];
}

export function whatIf(profile: StudentProfile, internship: Internship, state: LearningState, now = new Date()): WhatIfResult {
  const base = matchInternship(profile, internship, { now });
  const missing = [...base.missingRequired.map((s) => ({ s, required: true })), ...base.missingPreferred.map((s) => ({ s, required: false }))];
  const withSkills = (extra: string[]) => matchInternship({ ...profile, technicalSkills: [...profile.technicalSkills, ...extra] }, internship, { now }).score;
  return {
    currentScore: base.score,
    allSkillsScore: missing.length ? withSkills(missing.map((m) => m.s)) : base.score,
    rows: missing.map(({ s, required }) => {
      const ev = skillEvidence(s, state, profile);
      return { skill: canonicalSkill(s), required, hypotheticalScore: withSkills([s]), completedLessons: ev.completedLessons, evidence: ev.levels };
    }),
  };
}
