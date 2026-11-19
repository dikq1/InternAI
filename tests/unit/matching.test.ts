import { describe, expect, it } from "vitest";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { DEMO_STUDENTS } from "@/lib/demo/students";
import { checkEligibility, evaluateSkills, matchInternship, rankInternships, skillDemand } from "@/lib/matching/engine";
import { buildExplanation, isGroundedExplanation } from "@/lib/matching/explain";
import { emptyProfile } from "@/lib/profile";
import type { Internship, StudentProfile } from "@/lib/types";

const NOW = new Date("2026-11-18T12:00:00Z");
const [aidana, arman, dana] = DEMO_STUDENTS;
const pythonIntern = DEMO_INTERNSHIPS.find((i) => i.id === "demo-01")!;

function student(over: Partial<StudentProfile>): StudentProfile {
  return { ...emptyProfile("s"), fullName: "Test", ...over };
}
function internship(over: Partial<Internship>): Internship {
  return { ...pythonIntern, id: "x", eligibility: {}, ...over };
}

describe("matching engine — spec example", () => {
  it("CS student with Python/SQL/Git in Astana scores 87% for Python intern requiring Docker", () => {
    const s = student({ major: "Computer Science", technicalSkills: ["Python", "SQL", "Git"], city: "Астана", preferredCategories: ["backend"], preferredFormats: ["onsite"], studyYear: 3, graduationYear: 2028 });
    const m = matchInternship(s, pythonIntern, { now: NOW });
    expect(m.matchedSkills).toEqual(["Python", "SQL", "Git"]);
    expect(m.missingRequired).toEqual(["Docker"]);
    expect(m.requiredCoverage).toEqual({ matched: 3, total: 4 });
    expect(m.components.semantic).toBeNull();
    expect(m.score).toBe(87);
    expect(m.eligibility.status).toBe("eligible");
  });

  it("re-normalises weights when semantic similarity is unavailable", () => {
    const m = matchInternship(aidana, pythonIntern, { now: NOW });
    const sum = Object.values(m.weights).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 6);
    expect(m.weights.semantic).toBe(0);
    expect(m.weights.skills).toBeCloseTo(0.4 / 0.75, 6);
  });

  it("uses semantic similarity with 25% weight when provided", () => {
    const without = matchInternship(aidana, pythonIntern, { now: NOW });
    const withHigh = matchInternship(aidana, pythonIntern, { now: NOW, semantic: { "demo-01": 1 } });
    const withLow = matchInternship(aidana, pythonIntern, { now: NOW, semantic: { "demo-01": 0 } });
    expect(withHigh.weights.semantic).toBeCloseTo(0.25, 6);
    expect(withHigh.score).toBeGreaterThan(withLow.score);
    expect(withHigh.score).toBeGreaterThanOrEqual(without.score);
  });

  it("is deterministic for identical input", () => {
    const a = rankInternships(aidana, DEMO_INTERNSHIPS, { now: NOW });
    const b = rankInternships(aidana, DEMO_INTERNSHIPS, { now: NOW });
    expect(a).toEqual(b);
  });
});

describe("skills", () => {
  it("detects missing skills and canonicalises aliases", () => {
    const r = evaluateSkills(["python3", "postgres", "github"], ["Python", "SQL", "Git", "Docker"], ["Kubernetes"]);
    expect(r.matched).toEqual(["Python", "SQL", "Git"]); // postgres implies SQL, github → Git
    expect(r.missingRequired).toEqual(["Docker"]);
    expect(r.missingPreferred).toEqual(["Kubernetes"]);
  });

  it("gives partial credit for related skills but still lists them as missing", () => {
    const r = evaluateSkills(["MySQL"], ["PostgreSQL"], []);
    expect(r.missingRequired).toEqual(["PostgreSQL"]);
    expect(r.partial[0]).toMatchObject({ skill: "PostgreSQL", via: "MySQL", credit: 0.5 });
    expect(r.score).toBe(0.5);
  });

  it("implied skills count as matched (React → JavaScript)", () => {
    const r = evaluateSkills(["React"], ["JavaScript", "HTML"], []);
    expect(r.missingRequired).toEqual([]);
    expect(r.score).toBe(1);
  });

  it("aggregates skill demand across top matches", () => {
    const ranked = rankInternships(aidana, DEMO_INTERNSHIPS, { now: NOW });
    const demand = skillDemand(ranked, 10);
    expect(demand.length).toBeGreaterThan(0);
    expect(demand[0].count).toBeGreaterThanOrEqual(demand[demand.length - 1].count);
  });
});

describe("different student profiles", () => {
  it("each demo student gets a different top recommendation that fits their field", () => {
    const top = (s: StudentProfile) => DEMO_INTERNSHIPS.find((i) => i.id === rankInternships(s, DEMO_INTERNSHIPS, { now: NOW })[0].internshipId)!;
    expect(["backend", "data"]).toContain(top(aidana).category);
    expect(["frontend", "design"]).toContain(top(arman).category);
    expect(["finance", "business_analysis", "data"]).toContain(top(dana).category);
  });

  it("frontend student scores higher on frontend than on finance internship", () => {
    const fe = matchInternship(arman, DEMO_INTERNSHIPS.find((i) => i.id === "demo-03")!, { now: NOW });
    const fin = matchInternship(arman, DEMO_INTERNSHIPS.find((i) => i.id === "demo-09")!, { now: NOW });
    expect(fe.score).toBeGreaterThan(fin.score + 30);
  });
});

describe("hard eligibility constraints", () => {
  it("2nd-year student is ineligible for an internship requiring 3rd year+, regardless of skill score", () => {
    const s = student({ technicalSkills: ["Python", "SQL", "Git", "Docker"], major: "Computer Science", studyYear: 2, graduationYear: 2029, city: "Астана" });
    const m = matchInternship(s, pythonIntern, { now: NOW });
    expect(m.components.skills).toBe(1);
    expect(m.eligibility.status).toBe("ineligible");
    expect(m.eligibility.issues.map((i) => i.code)).toContain("study_year_too_low");
  });

  it("graduates fail the enrollment requirement", () => {
    const s = student({ studyYear: 4, graduationYear: 2025, major: "Computer Science" });
    expect(checkEligibility(s, pythonIntern, NOW).issues.map((i) => i.code)).toContain("not_enrolled");
  });

  it("major outside the allowed families is ineligible; unknown major is only flagged", () => {
    const fin = student({ major: "Finance", studyYear: 3, graduationYear: 2028 });
    expect(checkEligibility(fin, pythonIntern, NOW).status).toBe("ineligible");
    const unknown = student({ major: "", studyYear: 3, graduationYear: 2028 });
    expect(checkEligibility(unknown, pythonIntern, NOW).status).toBe("unknown");
  });

  it("checks language level", () => {
    const i = internship({ eligibility: { requiredLanguages: [{ language: "English", level: "B2" }] } });
    expect(checkEligibility(student({ languages: [{ language: "English", level: "B1" }] }), i, NOW).status).toBe("ineligible");
    expect(checkEligibility(student({ languages: [{ language: "English", level: "C1" }] }), i, NOW).status).toBe("eligible");
    expect(checkEligibility(student({ languages: [] }), i, NOW).issues[0].code).toBe("language_missing");
  });

  it("ranks ineligible internships after eligible ones", () => {
    const ranked = rankInternships(arman, DEMO_INTERNSHIPS, { now: NOW });
    const firstIneligible = ranked.findIndex((r) => r.eligibility.status === "ineligible");
    expect(firstIneligible).toBeGreaterThan(0);
    expect(ranked.slice(firstIneligible).every((r) => r.eligibility.status === "ineligible")).toBe(true);
  });
});

describe("explanations", () => {
  it("builds a grounded Russian explanation from computed results", () => {
    const s = student({ major: "Computer Science", technicalSkills: ["Python", "SQL", "Git"], city: "Астана", preferredCategories: ["backend"], preferredFormats: ["onsite"], studyYear: 3, graduationYear: 2028 });
    const m = matchInternship(s, pythonIntern, { now: NOW });
    const text = buildExplanation(m, pythonIntern, "ru");
    expect(text).toContain("Совместимость: 87%");
    expect(text).toContain("Python, SQL, Git");
    expect(text).toContain("Docker");
    expect(isGroundedExplanation(text, m)).toBe(true);
  });

  it("rejects AI text that changes the score or promises hiring", () => {
    const m = matchInternship(aidana, pythonIntern, { now: NOW });
    expect(isGroundedExplanation(`Совместимость ${m.score + 5}%`, m)).toBe(false);
    expect(isGroundedExplanation("Мы гарантируем, что вас наймут", m)).toBe(false);
  });
});
