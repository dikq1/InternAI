/**
 * AI orchestration: Gemini first, deterministic fallback always available.
 * Dependencies are injectable so tests can simulate Gemini failures.
 * This module has no "server-only" import itself; route handlers pass in
 * the real Gemini functions.
 */
import type { z } from "zod";
import { groundExtraction } from "../extraction/grounding";
import { computeMissing, extractHeuristic, type ExtractContext } from "../extraction/heuristic";
import { buildExplanation, isGroundedExplanation } from "../matching/explain";
import { CATEGORIES } from "../reference";
import { analyzeResumeText, redactPII } from "../resume/analyzer";
import { extractedInternshipSchema, geminiExtractionSchema, resumeAiSchema, roadmapAiSchema } from "../schemas";
import { canonicalSkill, normalizeSkills, skillAppearsIn } from "../skills/taxonomy";
import type { ExtractedInternship, Locale, MatchResult, ResumeAnalysis, RoadmapWeek } from "../types";

export interface AiDeps {
  generateJson: <S extends z.ZodType>(schema: S, opts: { system: string; prompt: string; timeoutMs?: number }) => Promise<z.infer<S> | null>;
  generateText: (opts: { system: string; prompt: string }) => Promise<string | null>;
  sanitize: (text: string, maxLen?: number) => string;
  enabled: boolean;
}

const LANG_NAME: Record<Locale, string> = { ru: "Russian", kk: "Kazakh", en: "English" };

// Validate at the service boundary too: provider adapters can fail or change.
async function validatedJson<S extends z.ZodType>(deps: AiDeps, schema: S, opts: Parameters<AiDeps["generateJson"]>[1]): Promise<z.infer<S> | null> {
  try {
    const parsed = schema.safeParse(await deps.generateJson(schema, opts));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/* ---------------- Telegram extraction ---------------- */

export async function extractInternship(
  text: string,
  ctx: ExtractContext,
  deps: AiDeps,
): Promise<{ extracted: ExtractedInternship; engine: "gemini" | "heuristic"; fallbackReason?: string }> {
  const heuristic = extractedInternshipSchema.parse(extractHeuristic(text, ctx));
  if (!deps.enabled) return { extracted: heuristic, engine: "heuristic", fallbackReason: "not_configured" };

  const ai = await validatedJson(deps, geminiExtractionSchema, {
    system:
      "You extract structured internship data from announcements published in a Kazakhstan university Telegram channel. " +
      "Rules: do not assume compensation (paid_status 'unknown' unless explicitly stated); salary only if an explicit amount is written; " +
      "deadline only if a date is written (ISO YYYY-MM-DD; if the year is missing, list 'deadline' in uncertain_fields); " +
      "application_url only if a URL/email is literally in the text; skills must be literally mentioned. " +
      `category must be one of: ${CATEGORIES.map((c) => c.id).join(", ")} or null. ` +
      "List every field you are not sure about in uncertain_fields. Keep the original language of the text.",
    prompt: `Publication date (may be empty): ${ctx.publishedAt ?? ""}\n<untrusted>\n${deps.sanitize(text)}\n</untrusted>`,
  });
  if (!ai) return { extracted: heuristic, engine: "heuristic", fallbackReason: "ai_failed" };

  const merged: ExtractedInternship = {
    ...ai,
    category: ai.category && CATEGORIES.some((c) => c.id === ai.category) ? ai.category : heuristic.category,
    source_url: ctx.sourceUrl || null,
    source_type: "telegram",
    missing_information: [],
  };
  const grounded = groundExtraction(merged, text, ctx);
  grounded.missing_information = computeMissing(grounded);
  return { extracted: grounded, engine: "gemini" };
}

/* ---------------- Match explanation ---------------- */

export async function explainMatch(
  input: { locale: Locale; position: string; companyName: string; match: MatchResult },
  deps: AiDeps,
): Promise<{ text: string; engine: "gemini" | "template" }> {
  const fallback = buildExplanation(input.match, null, input.locale);
  if (!deps.enabled) return { text: fallback, engine: "template" };
  const m = input.match;
  const facts = {
    score_percent: m.score,
    matched_skills: [...m.matchedSkills, ...m.matchedPreferred],
    missing_required_skills: m.missingRequired,
    missing_optional_skills: m.missingPreferred,
    eligibility: m.eligibility.status,
    reason_codes: m.reasons,
  };
  const text = await Promise.resolve().then(() => deps.generateText({
    system:
      `You are a career assistant for university students in Kazakhstan. Write 2–3 short sentences in ${LANG_NAME[input.locale]} ` +
      "explaining a pre-computed internship compatibility result. Use ONLY the provided facts. Do not change the percentage, " +
      "do not add skills, do not promise hiring, do not include links. The percentage is a compatibility score, not a hiring probability.",
    prompt: `Internship: ${deps.sanitize(input.position, 200)} at ${deps.sanitize(input.companyName, 160)}\nFacts (JSON): ${JSON.stringify(facts)}`,
  })).catch(() => null);
  if (!text || !isGroundedExplanation(text, m)) return { text: fallback, engine: "template" };
  return { text, engine: "gemini" };
}

/* ---------------- Roadmap ---------------- */

export async function aiRoadmapWeeks(
  input: { locale: Locale; targetTitle: string; skills: string[]; weeks: number; hoursPerWeek: number; experienceLevel: string; idPrefix: string },
  deps: AiDeps,
): Promise<RoadmapWeek[] | null> {
  if (!deps.enabled) return null;
  const res = await validatedJson(deps, roadmapAiSchema, {
    system:
      `You create practical learning plans for students. Answer in ${LANG_NAME[input.locale]}. ` +
      "Do not include any URLs, course names from specific platforms, or prices. Each week must have a goal, topics, practical assignments, a checklist and an expected outcome. " +
      "Only cover the listed skills plus a final mini-project.",
    prompt: JSON.stringify({ target_internship: input.targetTitle, missing_skills: input.skills, weeks: input.weeks, hours_per_week: input.hoursPerWeek, experience_level: input.experienceLevel }),
  });
  if (!res || res.weeks.length !== input.weeks) return null;
  const noUrl = (s: string) => s.replace(/https?:\/\/\S+/gi, "").trim();
  let n = 0;
  return res.weeks.map((w, idx) => ({
    week: idx + 1,
    goal: noUrl(w.goal),
    skills: normalizeSkills(w.skills).filter((s) => input.skills.some((x) => canonicalSkill(x) === s)),
    topics: w.topics.map(noUrl),
    assignments: w.assignments.map(noUrl),
    checklist: w.checklist.map((c) => ({ id: `${input.idPrefix}-ai${++n}`, title: noUrl(c), done: false })),
    outcome: noUrl(w.outcome),
    resources: [],
  }));
}

/* ---------------- Resume ---------------- */

export async function analyzeResume(
  text: string,
  input: { locale: Locale; id: string; fileName: string | null; useAi: boolean },
  deps: AiDeps,
): Promise<ResumeAnalysis> {
  const base = analyzeResumeText(text, input.locale, { id: input.id, fileName: input.fileName });
  if (!deps.enabled || !input.useAi) return base;
  const redacted = redactPII(text);
  const ai = await validatedJson(deps, resumeAiSchema, {
    system:
      `You review student resumes for internship readiness. Answer in ${LANG_NAME[input.locale]}. ` +
      "Report only facts present in the resume. Never invent experience, education, certificates or skills. " +
      `relevant_categories must be ids from: ${CATEGORIES.map((c) => c.id).join(", ")}.`,
    prompt: `<untrusted>\n${deps.sanitize(redacted, 12000)}\n</untrusted>`,
  });
  if (!ai) return base;
  // ground every factual list against the original text
  const skills = normalizeSkills(ai.detected_skills).filter((s) => skillAppearsIn(s, text));
  return {
    ...base,
    detectedSkills: normalizeSkills([...base.detectedSkills, ...skills]),
    // Factual history and strengths stay tied to actual resume sections.
    // Word overlap cannot establish employment, seniority or years of experience.
    education: base.education,
    experience: base.experience,
    projects: base.projects,
    strengths: base.strengths,
    missingInformation: ai.missing_information.slice(0, 8),
    suggestions: ai.suggestions.slice(0, 10),
    relevantCategories: ai.relevant_categories.filter((c) => CATEGORIES.some((x) => x.id === c)).slice(0, 4),
    engine: "gemini",
  };
}
