import { describe, expect, it } from "vitest";
import { findDuplicate, findDuplicateGroups } from "@/lib/extraction/dedupe";
import { groundExtraction } from "@/lib/extraction/grounding";
import { extractHeuristic } from "@/lib/extraction/heuristic";
import { contentHash, normalizeSourceUrl } from "@/lib/extraction/text-utils";
import { extractedInternshipSchema } from "@/lib/schemas";
import type { ExtractedInternship } from "@/lib/types";

const SAMPLE = `Компания DemoTech приглашает студентов
на стажировку Python Developer.

Требования:
Python, SQL, Git.

Формат: офис.
Город: Астана.

Оплата обсуждается.

Откликнуться:
https://example.com`;

const NOW = new Date("2026-11-18T12:00:00Z");

describe("heuristic Telegram extraction", () => {
  const r = extractHeuristic(SAMPLE, { sourceUrl: "https://t.me/demo_channel/42", now: NOW });

  it("extracts the spec example correctly", () => {
    expect(r.company_name).toBe("DemoTech");
    expect(r.position).toBe("Python Developer");
    expect(r.city).toBe("Астана");
    expect(r.work_format).toBe("onsite");
    expect(r.required_skills).toEqual(["Python", "SQL", "Git"]);
    expect(r.application_url).toBe("https://example.com");
    expect(r.source_url).toBe("https://t.me/demo_channel/42");
    expect(r.source_type).toBe("telegram");
  });

  it("does not assume compensation or invent a deadline", () => {
    expect(r.paid_status).toBe("unknown");
    expect(r.salary).toBeNull();
    expect(r.deadline).toBeNull();
    expect(r.uncertain_fields).toContain("paid_status");
    expect(r.missing_information).toEqual(expect.arrayContaining(["deadline", "paid_status"]));
  });

  it("produces output that passes the Zod schema", () => {
    expect(extractedInternshipSchema.safeParse(r).success).toBe(true);
  });

  it("does not put key/value lines into the requirements list", () => {
    expect(r.requirements).toEqual(["Python, SQL, Git."]);
  });

  it("never invents an application URL when none is present", () => {
    const x = extractHeuristic("Компания Alpha приглашает на стажировку Data Analyst. Требования: SQL, Excel. Город: Алматы.", { now: NOW });
    expect(x.application_url).toBeNull();
    expect(x.missing_information).toContain("application_url");
  });

  it("parses salary, remote format, preferred skills and deadline with year inference", () => {
    const x = extractHeuristic(
      `«Beta Soft» ищет стажёра Frontend Developer
Формат: удалённо
Зарплата: 200 000 тг
Требования:
- React, JavaScript
Будет плюсом: TypeScript
Приём заявок до 15 декабря
Подать заявку: https://forms.gle/abc123`,
      { publishedAt: "2026-11-10", now: NOW },
    );
    expect(x.company_name).toBe("Beta Soft");
    expect(x.work_format).toBe("remote");
    expect(x.paid_status).toBe("paid");
    expect(x.salary).toContain("200 000");
    expect(x.required_skills).toEqual(expect.arrayContaining(["React", "JavaScript"]));
    expect(x.preferred_skills).toEqual(["TypeScript"]);
    expect(x.deadline).toBe("2026-12-15");
    expect(x.uncertain_fields).toContain("deadline");
    expect(x.application_url).toBe("https://forms.gle/abc123");
  });

  it("detects explicit unpaid internships", () => {
    expect(extractHeuristic("Неоплачиваемая стажировка QA в компании Gamma, Караганда. Требования: ручное тестирование.", { now: NOW }).paid_status).toBe("unpaid");
  });

  it("parses numeric deadlines with explicit years without flagging them", () => {
    const x = extractHeuristic("Стажировка Data Analyst. Дедлайн: 01.12.2026. SQL, Python.", { now: NOW });
    expect(x.deadline).toBe("2026-12-01");
    expect(x.uncertain_fields).not.toContain("deadline");
  });
});

describe("grounding of AI output", () => {
  const hallucinated: ExtractedInternship = {
    company_name: "DemoTech",
    position: "Python Developer",
    description: "Стажировка",
    city: "Алматы",
    work_format: "remote",
    paid_status: "paid",
    salary: "300 000 ₸",
    category: "backend",
    required_skills: ["Python", "SQL", "Git", "Kubernetes"],
    preferred_skills: [],
    responsibilities: ["Строить ракеты"],
    requirements: [],
    deadline: "2026-12-31",
    application_url: "https://jobs.demotech.kz/apply",
    source_url: null,
    source_type: "telegram",
    confidence: 0.95,
    missing_information: [],
    uncertain_fields: [],
  };
  const g = groundExtraction(hallucinated, SAMPLE);

  it("removes values that are not present in the source text", () => {
    expect(g.application_url).toBeNull();
    expect(g.salary).toBeNull();
    expect(g.deadline).toBeNull();
    expect(g.city).toBeNull();
    expect(g.work_format).toBeNull();
    expect(g.required_skills).toEqual(["Python", "SQL", "Git"]);
    expect(g.responsibilities).toEqual([]);
    expect(g.paid_status).toBe("unknown");
  });

  it("flags every corrected field for admin review", () => {
    expect(g.uncertain_fields).toEqual(expect.arrayContaining(["application_url", "salary", "deadline", "city", "work_format", "required_skills", "paid_status"]));
  });

  it("keeps correct values", () => {
    const ok = groundExtraction({ ...hallucinated, city: "Астана", work_format: "onsite", salary: null, paid_status: "unknown", deadline: null, application_url: "https://example.com", required_skills: ["Python"] }, SAMPLE);
    expect(ok.city).toBe("Астана");
    expect(ok.work_format).toBe("onsite");
    expect(ok.application_url).toBe("https://example.com");
  });
});

describe("duplicate detection", () => {
  const existing = [{ id: "a", rawText: SAMPLE, sourceUrl: "https://t.me/demo_channel/42", contentHash: contentHash(SAMPLE) }];

  it("normalises Telegram URLs", () => {
    expect(normalizeSourceUrl("https://t.me/s/Demo_Channel/42?single")).toBe("t.me/demo_channel/42");
  });

  it("detects duplicates by source URL", () => {
    expect(findDuplicate({ text: "другой текст", sourceUrl: "t.me/s/demo_channel/42" }, existing)?.reason).toBe("source_url");
  });

  it("detects duplicates by normalised content (ignores spacing, case, emoji, links)", () => {
    const variant = `🔥 ${SAMPLE.toUpperCase().replace(/\n/g, "  \n ")} https://other.link`;
    expect(findDuplicate({ text: variant }, existing)?.reason).toBe("content_hash");
  });

  it("detects near-duplicates", () => {
    const near = SAMPLE.replace("Оплата обсуждается.", "Оплата обсуждается на собеседовании.");
    const d = findDuplicate({ text: near }, existing);
    expect(d?.reason).toBe("similar_content");
    expect(d!.similarity).toBeGreaterThanOrEqual(0.8);
  });

  it("does not flag different announcements", () => {
    expect(findDuplicate({ text: "Компания Omega приглашает дизайнеров на стажировку UI/UX в Алматы. Figma обязательно." }, existing)).toBeNull();
  });

  it("groups duplicates among existing items", () => {
    const groups = findDuplicateGroups([...existing, { id: "b", rawText: SAMPLE + " ", sourceUrl: null, contentHash: null }, { id: "c", rawText: "совсем другое объявление о стажировке", sourceUrl: null, contentHash: null }]);
    expect(groups).toEqual([["a", "b"]]);
  });
});
