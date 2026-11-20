import { afterEach, expect, it, vi } from "vitest";
import { extractInternship, type AiDeps } from "@/lib/ai/services";
import { DEFAULT_FILTERS, filterInternships } from "@/lib/filters";
import { matchInternship } from "@/lib/matching/engine";
import { buildExplanation } from "@/lib/matching/explain";
import { emptyProfile } from "@/lib/profile";
import { internshipInputSchema } from "@/lib/schemas";
import { DemoRepository } from "@/lib/store/demo-repository";

afterEach(() => vi.unstubAllGlobals());

it("runs extraction → draft → explicit approval → search → explainable match → duplicate rejection", async () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) });
  const now = new Date("2026-11-19T12:00:00Z");
  const raw = "Компания: CampusPartner\nПозиция: Python Developer Intern\nГород: Астана\nФормат: офис\nТребования: Python, SQL, Git, Docker\nДедлайн: 15 декабря 2026\nПодать заявку: https://example.com/apply";
  const result = await extractInternship(raw, { sourceUrl: "https://t.me/university/45", now }, { enabled: false } as AiDeps);
  const e = result.extracted;
  // Admin-reviewed input uses the existing contract; extraction alone never publishes.
  const input = internshipInputSchema.parse({
    companyName: e.company_name, position: e.position, description: e.description ?? "",
    city: e.city, workFormat: e.work_format, paidStatus: e.paid_status, salary: e.salary,
    category: "backend", requiredSkills: e.required_skills, preferredSkills: e.preferred_skills,
    responsibilities: e.responsibilities, requirements: e.requirements,
    eligibility: { requiresEnrollment: true, minStudyYear: 3 }, beginnerFriendly: false,
    deadline: e.deadline, applicationUrl: e.application_url, sourceUrl: e.source_url, publishedAt: "2026-11-19",
  });
  const repository = new DemoRepository("pipeline-student");
  const args = { input, status: "draft" as const, import: { rawText: raw, engine: result.engine, extracted: e } };
  const created = await repository.createInternship(args);
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error("draft_creation_failed");
  const id = created.internship.id;
  const filters = { ...DEFAULT_FILTERS, q: "CampusPartner" };
  expect(filterInternships((await repository.load()).internships, filters, {}, now)).toEqual([]);
  await repository.setInternshipStatus(id, "active");
  const [listing] = filterInternships((await repository.load()).internships, filters, {}, now);
  expect(listing.sourceUrl).toBe("https://t.me/university/45");
  expect(listing.rawText).toBe(raw);
  expect(listing.salary).toBeNull();
  const student = { ...emptyProfile("pipeline-student"), technicalSkills: ["Python", "SQL", "Git"], major: "Computer Science", studyYear: 3, graduationYear: 2028, city: "Астана", preferredCategories: ["backend"], preferredFormats: ["onsite" as const] };
  const match = matchInternship(student, listing, { now });
  expect(match.score).toBe(87);
  expect(match.missingRequired).toEqual(["Docker"]);
  expect(match.eligibility.status).toBe("eligible");
  expect(buildExplanation(match, listing, "ru")).toContain("Docker");
  expect((await repository.createInternship(args)).ok).toBe(false);
});
