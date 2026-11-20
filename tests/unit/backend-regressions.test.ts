import { describe, expect, it, vi } from "vitest";
import { analyzeResume, explainMatch, extractInternship, type AiDeps } from "@/lib/ai/services";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { extractHeuristic } from "@/lib/extraction/heuristic";
import { groundExtraction } from "@/lib/extraction/grounding";
import { findDuplicate } from "@/lib/extraction/dedupe";
import { checkEligibility, matchInternship } from "@/lib/matching/engine";
import { isGroundedExplanation } from "@/lib/matching/explain";
import { emptyProfile } from "@/lib/profile";
import { redactPII } from "@/lib/resume/analyzer";
import { importRequestSchema } from "@/lib/schemas";
import { SKILLS, skillAppearsIn } from "@/lib/skills/taxonomy";

const NOW = new Date("2026-11-19T12:00:00Z");
const ctx = { now: NOW, publishedAt: "2026-11-19", sourceUrl: "https://t.me/university/42" };
const text = "Компания: Alpha\nПозиция: Python Intern\nТребования: Python, SQL\nДедлайн: 15 декабря 2026\nОплата обсуждается.";
const base = extractHeuristic(text, ctx);
const deps = (value: unknown, reject = false): AiDeps => ({
  enabled: true,
  sanitize: (s) => s,
  generateJson: vi.fn(async () => { if (reject) throw new Error("provider unavailable"); return value; }) as AiDeps["generateJson"],
  generateText: vi.fn(async () => { if (reject) throw new Error("provider unavailable"); return null; }),
});

describe("extraction grounding regressions", () => {
  it.each(["Deadline: 2026-12-15", "Apply by Dec 15, 2026"])("parses an explicit English deadline: %s", (input) => {
    expect(extractHeuristic(input, ctx).deadline).toBe("2026-12-15");
  });
  it.each(["2026-11-15", "2030-12-15"])("rejects a changed deadline %s", (deadline) => {
    const result = groundExtraction({ ...base, deadline }, text, ctx);
    expect(result.deadline).toBeNull();
    expect(result.uncertain_fields).toContain("deadline");
  });
  it("keeps an explicit deadline and flags an inferred year", () => {
    expect(groundExtraction(base, text, ctx).deadline).toBe("2026-12-15");
    const short = text.replace(" 2026", "");
    const result = groundExtraction({ ...base, uncertain_fields: [] }, short, ctx);
    expect(result.deadline).toBe("2026-12-15");
    expect(result.uncertain_fields).toContain("deadline");
  });
  it("does not construct salary from unrelated numbers", () => {
    const result = groundExtraction({ ...base, salary: "200 000 ₸", paid_status: "paid" }, "200 студентов. Номер объявления 000.");
    expect(result.salary).toBeNull();
    expect(result.paid_status).toBe("unknown");
  });
  it("does not interpret unpaid as paid", () => {
    expect(groundExtraction({ ...base, salary: null, paid_status: "paid" }, "Unpaid internship").paid_status).toBe("unknown");
  });
  it("keeps a salary literally stated in the source", () => {
    expect(groundExtraction({ ...base, salary: "200 000 ₸", paid_status: "paid" }, "Salary: 200 000 ₸").salary).toBe("200 000 ₸");
  });
  it("rejects partially invented company names", () => {
    expect(groundExtraction({ ...base, company_name: "Alpha Google" }, text).company_name).toBeNull();
  });
  it("does not treat projects, training or responsibilities as required skills", () => {
    const result = extractHeuristic("Позиция: Backend Intern\nТребования: Python\nБудет плюсом: SQL\nОбязанности: работать с Kubernetes\nУсловия: обучим Docker", ctx);
    expect(result.required_skills).toEqual(["Python"]);
    expect(result.preferred_skills).toEqual(["SQL"]);
  });
  it("preserves original case of application URLs", () => {
    const source = "Apply: https://example.com/ApplyABC";
    expect(groundExtraction({ ...base, application_url: "https://example.com/applyabc" }, source).application_url).toBeNull();
  });
  it("does not ground custom skills by substring", () => {
    expect(skillAppearsIn("Rust", "We value trust and teamwork")).toBe(false);
    expect(skillAppearsIn("CustomTool", "Use CustomTool daily")).toBe(true);
  });
  it("leaves absent facts unknown and is deterministic", () => {
    const input = "Приглашаем студентов пройти стажировку. Подробности будут позже.";
    const a = extractHeuristic(input, ctx);
    expect(a).toEqual(extractHeuristic(input, ctx));
    expect([a.company_name, a.salary, a.deadline, a.application_url]).toEqual([null, null, null, null]);
  });
  it("detects a repeat from another Telegram URL", () => {
    expect(findDuplicate({ text, sourceUrl: "https://t.me/other/1" }, [{ id: "existing", rawText: text, sourceUrl: ctx.sourceUrl }])?.id).toBe("existing");
  });
  it("bounds fallback arrays and rejects malformed source application links", async () => {
    const source = `Позиция: Intern\nТребования: ${SKILLS.map((s) => s.name).join(", ")}\n${"Python ".repeat(100)}\nПодать заявку: https://`;
    const result = await extractInternship(source, ctx, { ...deps(null), enabled: false });
    expect(result.engine).toBe("heuristic");
    expect(result.extracted.required_skills.length).toBeLessThanOrEqual(30);
    expect(result.extracted.requirements.every((line) => line.length <= 400)).toBe(true);
    expect(result.extracted.application_url).toBeNull();
  });
});

describe("AI service boundary", () => {
  it.each([{}, { ...base, required_skills: "Python" }, { ...base, deadline: "2026-02-30" }])("falls back on malformed provider output", async (value) => {
    const result = await extractInternship(text, ctx, deps(value));
    expect(result.engine).toBe("heuristic");
    expect(result.extracted).toEqual(base);
  });
  it("falls back when the provider throws", async () => {
    expect((await extractInternship(text, ctx, deps(null, true))).engine).toBe("heuristic");
  });
  it("resume analysis falls back on invalid output or failure", async () => {
    for (const d of [deps({}), deps(null, true)]) {
      expect((await analyzeResume("Skills\nPython, SQL", { locale: "en", id: "r", fileName: null, useAi: true }, d)).engine).toBe("deterministic");
    }
  });
  it("does not invent experience by reusing words from a project", async () => {
    const resume = "Test Student\nProjects\nBuilt Python tools for Google open source projects";
    const result = await analyzeResume(resume, { locale: "en", id: "r", fileName: null, useAi: true }, deps({ detected_skills: ["Python"], education: [], experience: ["Senior Python engineer at Google"], projects: [], strengths: ["5 years of professional Python experience"], missing_information: [], suggestions: [], relevant_categories: ["backend"] }));
    expect(result.experience).toEqual([]);
    expect(result.strengths.join(" ")).not.toContain("5 years");
    expect(result.projects).toContain("Built Python tools for Google open source projects");
  });
  it("explanation provider failure uses the template", async () => {
    const match = matchInternship(emptyProfile("s"), DEMO_INTERNSHIPS[0], { now: NOW });
    expect((await explainMatch({ locale: "en", position: "Intern", companyName: "Alpha", match }, deps(null, true))).engine).toBe("template");
  });
});

describe("matching, privacy and validation", () => {
  it("uses soft skills when required and preserves score breakdown", () => {
    const listing = { ...DEMO_INTERNSHIPS[0], requiredSkills: ["Python", "Teamwork"], preferredSkills: [], eligibility: {} };
    const student = { ...emptyProfile("s"), technicalSkills: ["Python"], softSkills: ["Teamwork"] };
    const match = matchInternship(student, listing, { now: NOW });
    expect(match.missingRequired).toEqual([]);
    expect(match.components.skills).toBe(1);
    const sum = Object.entries(match.weights).reduce((n, [key, weight]) => n + weight * (match.components[key as keyof typeof match.components] ?? 0), 0);
    expect(match.score).toBe(Math.round(sum * 100));
  });
  it("recognizes localized language names in eligibility checks", () => {
    const student = { ...emptyProfile("s"), languages: [{ language: "Английский", level: "B2" as const }] };
    const listing = { ...DEMO_INTERNSHIPS[0], eligibility: { requiredLanguages: [{ language: "English", level: "B2" as const }] } };
    expect(checkEligibility(student, listing, NOW).status).toBe("eligible");
  });
  it("rejects invented skills and fractional changed percentages in explanations", () => {
    const match = matchInternship(emptyProfile("s"), DEMO_INTERNSHIPS[0], { now: NOW });
    expect(isGroundedExplanation(`Compatibility ${match.score}%. You know Kubernetes.`, match)).toBe(false);
    expect(isGroundedExplanation(`Compatibility 99.${match.score}%.`, match)).toBe(false);
  });
  it.each(["2026-02-30", "2026-13-01"])("rejects impossible publication date %s", (publishedAt) => {
    expect(importRequestSchema.safeParse({ text, publishedAt }).success).toBe(false);
  });
  it.each(["https://", "https://exa mple.com"])("rejects invalid URL %s", (sourceUrl) => {
    expect(importRequestSchema.safeParse({ text, sourceUrl }).success).toBe(false);
  });
  it("removes identifying portfolio links before sending to AI", () => {
    const result = redactPII("Test Student\nhttps://github.com/student-name\nwww.gitlab.com/student-name\nEmail: student@example.com");
    expect(result).not.toContain("student-name");
    expect(result).not.toContain("student@example.com");
  });
});
