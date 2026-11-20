import { describe, expect, it } from "vitest";
import { DEMO_INTERNSHIPS } from "@/lib/demo/internships";
import { DEMO_RESUME_TEXT, DEMO_STUDENTS } from "@/lib/demo/students";
import { DEFAULT_FILTERS, effectiveStatus, filterInternships, paginate } from "@/lib/filters";
import { rankInternships } from "@/lib/matching/engine";
import { profileCompletion, emptyProfile } from "@/lib/profile";
import { analyzeResumeText, redactPII } from "@/lib/resume/analyzer";
import { generateRoadmap, roadmapProgress } from "@/lib/roadmap/generator";
import { detectSkills } from "@/lib/skills/taxonomy";

const NOW = new Date("2026-11-18T12:00:00Z");
const run = (f: Partial<typeof DEFAULT_FILTERS>) => filterInternships(DEMO_INTERNSHIPS, { ...DEFAULT_FILTERS, ...f }, {}, NOW);

describe("internship filtering", () => {
  it("always hides expired listings from search results (records are kept)", () => {
    expect(effectiveStatus(DEMO_INTERNSHIPS.find((i) => i.id === "demo-23")!, NOW)).toBe("expired");
    expect(run({}).some((i) => i.id === "demo-23")).toBe(false);
    expect(run({ sort: "deadline" }).some((i) => i.id === "demo-23")).toBe(false);
    expect(DEMO_INTERNSHIPS.some((i) => i.id === "demo-23")).toBe(true);
  });

  it("searches by title, company and skill (with aliases)", () => {
    expect(run({ q: "python developer" }).map((i) => i.id)).toContain("demo-01");
    expect(run({ q: "NomadByte" }).every((i) => i.companyName === "NomadByte")).toBe(true);
    expect(run({ q: "postgres" }).map((i) => i.id).sort()).toEqual(["demo-12", "demo-24"]);
  });

  it("filters by city, format, paid status, category and beginner flag", () => {
    expect(run({ city: "Алматы" }).every((i) => i.city === "Алматы")).toBe(true);
    expect(run({ city: "almaty" }).length).toBe(run({ city: "Алматы" }).length);
    expect(run({ format: "remote" }).every((i) => i.workFormat === "remote")).toBe(true);
    expect(run({ paid: "unpaid" }).map((i) => i.id).sort()).toEqual(["demo-06", "demo-18"]);
    expect(run({ category: "security" }).length).toBe(2);
    expect(run({ beginnerOnly: true }).every((i) => i.beginnerFriendly)).toBe(true);
  });

  it("combines filters", () => {
    const r = run({ city: "Астана", category: "backend" });
    expect(r.map((i) => i.id).sort()).toEqual(["demo-01", "demo-24"]);
  });

  it("sorts by match, deadline and newest", () => {
    const matches = Object.fromEntries(rankInternships(DEMO_STUDENTS[0], DEMO_INTERNSHIPS, { now: NOW }).map((m) => [m.internshipId, m]));
    const byMatch = filterInternships(DEMO_INTERNSHIPS, DEFAULT_FILTERS, matches, NOW);
    const eligibleScores = byMatch.filter((i) => matches[i.id].eligibility.status === "eligible").map((i) => matches[i.id].score);
    expect(eligibleScores).toEqual([...eligibleScores].sort((a, b) => b - a));
    const byDeadline = run({ sort: "deadline" }).filter((i) => i.deadline).map((i) => i.deadline!);
    expect(byDeadline).toEqual([...byDeadline].sort());
    const newest = run({ sort: "newest" });
    expect(newest[0].publishedAt! >= newest[newest.length - 1].publishedAt!).toBe(true);
  });

  it("paginates", () => {
    const p = paginate(run({}), 3, 9);
    expect(p.pages).toBe(3);
    expect(p.items.length).toBe(24 - 18);
    expect(paginate([], 5, 9)).toMatchObject({ page: 1, pages: 1, total: 0 });
  });
});

describe("roadmap generator", () => {
  it("builds the default 4-week Docker roadmap ending with a project", () => {
    const r = generateRoadmap({ id: "r1", skills: ["Docker"], targetTitle: "Python Developer Intern", internshipId: "demo-01", locale: "ru" });
    expect(r.weeks).toHaveLength(4);
    expect(r.weeks[0].goal).toContain("Docker");
    expect(r.weeks[3].goal).toContain("Python Developer Intern");
    expect(r.weeks.every((w) => w.topics.length > 0 && w.assignments.length > 0 && w.checklist.length > 0 && w.outcome)).toBe(true);
    expect(r.weeks[0].resources[0].url).toBe("https://docs.docker.com/");
  });

  it("spreads several skills across weeks and respects custom duration", () => {
    const r = generateRoadmap({ id: "r2", skills: ["Docker", "Kubernetes", "CI/CD"], targetTitle: "DevOps Intern", internshipId: null, weeks: 6, hoursPerWeek: 12, locale: "en" });
    expect(r.weeks).toHaveLength(6);
    expect(new Set(r.weeks.slice(0, 5).flatMap((w) => w.skills))).toEqual(new Set(["Docker", "Kubernetes", "CI/CD"]));
  });

  it("tracks progress", () => {
    const r = generateRoadmap({ id: "r3", skills: ["SQL"], targetTitle: "Analyst", internshipId: null, locale: "kk" });
    r.weeks[0].checklist[0].done = true;
    const p = roadmapProgress(r);
    expect(p.done).toBe(1);
    expect(p.percent).toBe(Math.round((1 / p.total) * 100));
  });

  it("produces a polishing plan when there are no missing skills", () => {
    const r = generateRoadmap({ id: "r4", skills: [], targetTitle: "X", internshipId: null, locale: "ru" });
    expect(r.weeks).toHaveLength(1);
  });

  it("never includes URLs that are not in the verified registry", () => {
    const r = generateRoadmap({ id: "r5", skills: ["Flutter", "SEO"], targetTitle: "X", internshipId: null, locale: "ru" });
    expect(r.weeks.flatMap((w) => w.resources)).toEqual([]);
  });
});

describe("resume analysis", () => {
  it("detects skills, education and projects only from the text", () => {
    const a = analyzeResumeText(DEMO_RESUME_TEXT, "ru", { id: "a", fileName: null });
    expect(a.detectedSkills).toEqual(expect.arrayContaining(["Python", "SQL", "Pandas", "Git", "Linux"]));
    expect(a.education[0]).toContain("Astana IT University");
    expect(a.projects).toHaveLength(2);
    expect(a.experience).toEqual([]);
    expect(a.relevantCategories.length).toBeGreaterThan(0);
  });

  it("redacts personal identifiers before AI processing", () => {
    const red = redactPII("Иван Иванов\nEmail: ivan@mail.kz\nТел: +7 701 123 45 67\nИИН: 990101300123\nhttps://linkedin.com/in/ivan\nhttps://github.com/ivan");
    expect(red).not.toContain("Иван Иванов");
    expect(red).not.toContain("ivan@mail.kz");
    expect(red).not.toContain("701 123");
    expect(red).not.toContain("990101300123");
    expect(red).not.toContain("linkedin.com/in/ivan");
    expect(red).not.toContain("github.com/ivan");
  });
});

describe("skill detection", () => {
  it("does not mistake common words for skills", () => {
    expect(detectSkills("We go to the office. Our CV template is great.")).toEqual([]);
    expect(detectSkills("Стек: Python, Go, SQL")).toEqual(["Python", "Go", "SQL"]);
    expect(detectSkills("Знание C++ и C# будет плюсом")).toEqual(["C++", "C#"]);
    expect(detectSkills("Опыт с Node.js и Vue.js")).toEqual(["Node.js", "Vue.js"]);
  });
});

describe("profile completion", () => {
  it("is 0-ish for empty and high for demo profiles", () => {
    expect(profileCompletion(emptyProfile("x")).percent).toBeLessThan(10);
    expect(profileCompletion(DEMO_STUDENTS[0]).percent).toBeGreaterThanOrEqual(90);
  });
});
