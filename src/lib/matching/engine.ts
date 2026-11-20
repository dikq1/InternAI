/**
 * Deterministic internship matching engine.
 *
 * Score = weighted sum of components (each 0..1):
 *   skills 40% · semantic 25% · category 15% · location 10% · work format 10%
 * When no semantic similarity is available the remaining weights are
 * re-normalised (divided by 0.75) so scores stay on a 0..100 scale.
 *
 * Hard eligibility conditions (enrollment, study year, major, language) are
 * evaluated separately and never mixed into the weighted score: an
 * ineligible internship keeps its compatibility score but is ranked after
 * eligible ones and clearly flagged.
 *
 * Owned by Developer 3. Pure functions only — no I/O, no randomness.
 */
import { CATEGORIES, canonicalCity, categoriesFromInterests, majorFamilies } from "../reference";
import { expandWithImplied, getSkill, normalizeSkills } from "../skills/taxonomy";
import type {
  CefrLevel,
  EligibilityIssue,
  EligibilityStatus,
  Internship,
  MatchResult,
  ReasonCode,
  ScoreComponents,
  StudentProfile,
} from "../types";

export const BASE_WEIGHTS: Record<keyof ScoreComponents, number> = {
  skills: 0.4,
  semantic: 0.25,
  category: 0.15,
  location: 0.1,
  format: 0.1,
};

const PREFERRED_SKILL_WEIGHT = 0.5;
const RELATED_SKILL_CREDIT = 0.5;
/** Neutral value used when an internship does not specify a criterion. */
const NEUTRAL = 0.5;

const CEFR_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2", "native"];

function languageKey(language: string): string {
  const key = language.trim().toLowerCase();
  const aliases: Record<string, string> = {
    english: "en", английский: "en", ағылшын: "en", en: "en",
    russian: "ru", русский: "ru", орыс: "ru", ru: "ru",
    kazakh: "kk", казахский: "kk", қазақ: "kk", қазақша: "kk", kk: "kk",
  };
  return aliases[key] ?? key;
}

export interface MatchOptions {
  /** Map internshipId → cosine similarity (0..1) from embeddings, if available. */
  semantic?: Record<string, number>;
  /** Reference date for enrollment checks; injected for reproducibility. */
  now?: Date;
}

/* ---------------- Skills ---------------- */

interface SkillEval {
  score: number;
  matched: string[];
  matchedPreferred: string[];
  partial: { skill: string; via: string; credit: number }[];
  missingRequired: string[];
  missingPreferred: string[];
  specified: boolean;
}

function evalSkill(target: string, have: Set<string>, haveList: string[]): { credit: number; via?: string } {
  const key = target.toLowerCase();
  if (have.has(key)) return { credit: 1 };
  // related skill → partial credit (symmetric relation)
  const targetDef = getSkill(target);
  for (const h of haveList) {
    const hDef = getSkill(h);
    const rel =
      targetDef?.related?.some((r) => r.toLowerCase() === h.toLowerCase()) ||
      hDef?.related?.some((r) => r.toLowerCase() === key);
    if (rel) return { credit: RELATED_SKILL_CREDIT, via: h };
  }
  return { credit: 0 };
}

export function evaluateSkills(studentSkills: readonly string[], required: readonly string[], preferred: readonly string[]): SkillEval {
  const haveList = normalizeSkills(studentSkills);
  const have = expandWithImplied(haveList);
  const req = normalizeSkills(required);
  const pref = normalizeSkills(preferred).filter((p) => !req.some((r) => r.toLowerCase() === p.toLowerCase()));

  const res: SkillEval = { score: NEUTRAL, matched: [], matchedPreferred: [], partial: [], missingRequired: [], missingPreferred: [], specified: req.length + pref.length > 0 };
  if (!res.specified) return res;

  let earned = 0;
  let total = 0;
  for (const s of req) {
    total += 1;
    const e = evalSkill(s, have, haveList);
    earned += e.credit;
    if (e.credit === 1) res.matched.push(s);
    else {
      res.missingRequired.push(s);
      if (e.via) res.partial.push({ skill: s, via: e.via, credit: e.credit });
    }
  }
  for (const s of pref) {
    total += PREFERRED_SKILL_WEIGHT;
    const e = evalSkill(s, have, haveList);
    earned += e.credit * PREFERRED_SKILL_WEIGHT;
    if (e.credit === 1) res.matchedPreferred.push(s);
    else {
      res.missingPreferred.push(s);
      if (e.via) res.partial.push({ skill: s, via: e.via, credit: e.credit });
    }
  }
  res.score = total > 0 ? earned / total : NEUTRAL;
  return res;
}

/* ---------------- Category / location / format ---------------- */

export function studentCategories(p: Pick<StudentProfile, "preferredCategories" | "careerInterests">): string[] {
  return [...new Set([...p.preferredCategories, ...categoriesFromInterests(p.careerInterests)])];
}

function categoryScore(p: StudentProfile, internship: Internship): { value: number; reason: ReasonCode } {
  if (!internship.category) return { value: NEUTRAL, reason: "category_other" };
  if (studentCategories(p).includes(internship.category)) return { value: 1, reason: "category_preferred" };
  const fams = majorFamilies(p.major);
  const cat = CATEGORIES.find((c) => c.id === internship.category);
  if (cat && fams.some((f) => cat.families.includes(f))) return { value: 0.5, reason: "category_related" };
  return { value: 0, reason: "category_other" };
}

function locationScore(p: StudentProfile, internship: Internship): { value: number; reason: ReasonCode } {
  if (internship.workFormat === "remote") return { value: 1, reason: "location_remote" };
  const ic = canonicalCity(internship.city);
  const sc = canonicalCity(p.city);
  if (!ic || !sc) return { value: NEUTRAL, reason: "location_unknown" };
  if (ic.toLowerCase() === sc.toLowerCase()) return { value: 1, reason: "location_same_city" };
  // hybrid in another city is slightly easier than full onsite relocation
  return { value: internship.workFormat === "hybrid" ? 0.3 : 0.2, reason: "location_other_city" };
}

function formatScore(p: StudentProfile, internship: Internship): { value: number; reason: ReasonCode } {
  if (!internship.workFormat) return { value: NEUTRAL, reason: "format_unknown" };
  if (p.preferredFormats.length === 0) return { value: 1, reason: "format_preferred" };
  if (p.preferredFormats.includes(internship.workFormat)) return { value: 1, reason: "format_preferred" };
  // hybrid is a reasonable compromise for anyone who accepts onsite or remote
  if (internship.workFormat === "hybrid") return { value: 0.5, reason: "format_not_preferred" };
  return { value: 0, reason: "format_not_preferred" };
}

/* ---------------- Eligibility (hard constraints) ---------------- */

function langLevelIndex(l: CefrLevel): number {
  return CEFR_ORDER.indexOf(l);
}

export function checkEligibility(p: StudentProfile, internship: Internship, now: Date = new Date()): { status: EligibilityStatus; issues: EligibilityIssue[] } {
  const e = internship.eligibility ?? {};
  const issues: EligibilityIssue[] = [];

  if (e.requiresEnrollment) {
    if (p.graduationYear == null) issues.push({ code: "graduation_unknown", severity: "soft" });
    else {
      // academic year in KZ ends ~ June: graduating in the current year after June = graduated
      const graduated = p.graduationYear < now.getFullYear() || (p.graduationYear === now.getFullYear() && now.getMonth() >= 6);
      if (graduated) issues.push({ code: "not_enrolled", severity: "hard" });
    }
  }

  if (e.minStudyYear != null || e.maxStudyYear != null) {
    if (p.studyYear == null) issues.push({ code: "study_year_unknown", severity: "soft" });
    else {
      if (e.minStudyYear != null && p.studyYear < e.minStudyYear) issues.push({ code: "study_year_too_low", severity: "hard", params: { min: e.minStudyYear, year: p.studyYear } });
      if (e.maxStudyYear != null && p.studyYear > e.maxStudyYear) issues.push({ code: "study_year_too_high", severity: "hard", params: { max: e.maxStudyYear, year: p.studyYear } });
    }
  }

  if (e.majorFamilies && e.majorFamilies.length > 0) {
    const fams = majorFamilies(p.major);
    if (!p.major.trim()) issues.push({ code: "major_unknown", severity: "soft" });
    else if (fams.length === 0) issues.push({ code: "major_unknown", severity: "soft" });
    else if (!fams.some((f) => e.majorFamilies!.includes(f))) issues.push({ code: "major_mismatch", severity: "hard", params: { families: e.majorFamilies.join(",") } });
  }

  for (const req of e.requiredLanguages ?? []) {
    const has = p.languages.filter((l) => languageKey(l.language) === languageKey(req.language))
      .sort((a, b) => langLevelIndex(b.level) - langLevelIndex(a.level))[0];
    if (!has) issues.push({ code: "language_missing", severity: "hard", params: { language: req.language, level: req.level } });
    else if (langLevelIndex(has.level) < langLevelIndex(req.level)) issues.push({ code: "language_level_low", severity: "hard", params: { language: req.language, level: req.level, have: has.level } });
  }

  const status: EligibilityStatus = issues.some((i) => i.severity === "hard") ? "ineligible" : issues.length ? "unknown" : "eligible";
  return { status, issues };
}

/* ---------------- Main ---------------- */

export function matchInternship(profile: StudentProfile, internship: Internship, opts: MatchOptions = {}): MatchResult {
  const skills = evaluateSkills([...profile.technicalSkills, ...profile.softSkills], internship.requiredSkills, internship.preferredSkills);
  const cat = categoryScore(profile, internship);
  const loc = locationScore(profile, internship);
  const fmt = formatScore(profile, internship);
  const semRaw = opts.semantic?.[internship.id];
  const semantic = typeof semRaw === "number" && Number.isFinite(semRaw) ? Math.min(1, Math.max(0, semRaw)) : null;

  const components: ScoreComponents = { skills: skills.score, semantic, category: cat.value, location: loc.value, format: fmt.value };

  const active = (Object.keys(BASE_WEIGHTS) as (keyof ScoreComponents)[]).filter((k) => components[k] !== null);
  const totalWeight = active.reduce((s, k) => s + BASE_WEIGHTS[k], 0);
  const weights = { skills: 0, semantic: 0, category: 0, location: 0, format: 0 } as Record<keyof ScoreComponents, number>;
  let raw = 0;
  for (const k of active) {
    weights[k] = BASE_WEIGHTS[k] / totalWeight;
    raw += (components[k] as number) * weights[k];
  }
  const score = Math.round(Math.min(1, Math.max(0, raw)) * 100);

  const reasons: ReasonCode[] = [];
  if (!skills.specified) reasons.push("skills_unspecified");
  else if (skills.score >= 0.75) reasons.push("skills_strong");
  else if (skills.score >= 0.4) reasons.push("skills_partial");
  else reasons.push("skills_weak");
  if (semantic !== null && semantic >= 0.7) reasons.push("semantic_high");
  reasons.push(cat.reason, loc.reason, fmt.reason);

  const reqTotal = normalizeSkills(internship.requiredSkills).length;

  return {
    internshipId: internship.id,
    score,
    components,
    weights,
    matchedSkills: skills.matched,
    matchedPreferred: skills.matchedPreferred,
    partialMatches: skills.partial,
    missingRequired: skills.missingRequired,
    missingPreferred: skills.missingPreferred,
    requiredCoverage: { matched: skills.matched.length, total: reqTotal },
    eligibility: checkEligibility(profile, internship, opts.now),
    reasons,
  };
}

const ELIGIBILITY_RANK: Record<EligibilityStatus, number> = { eligible: 0, unknown: 1, ineligible: 2 };

/** Rank internships for a student. Stable and reproducible. */
export function rankInternships(profile: StudentProfile, internships: readonly Internship[], opts: MatchOptions = {}): MatchResult[] {
  return internships
    .map((i) => matchInternship(profile, i, opts))
    .sort(
      (a, b) =>
        ELIGIBILITY_RANK[a.eligibility.status] - ELIGIBILITY_RANK[b.eligibility.status] ||
        b.score - a.score ||
        a.internshipId.localeCompare(b.internshipId),
    );
}

/** Whether a profile has enough data for meaningful matching. */
export function canMatch(profile: StudentProfile | null | undefined): profile is StudentProfile {
  return !!profile && profile.technicalSkills.length > 0;
}

/**
 * Aggregate missing skills across the top N matches to show which skills
 * would unlock the most opportunities. Deterministic.
 */
export function skillDemand(matches: readonly MatchResult[], topN = 10): { skill: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const m of matches.slice(0, topN)) for (const s of m.missingRequired) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts.entries()].map(([skill, count]) => ({ skill, count })).sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));
}
