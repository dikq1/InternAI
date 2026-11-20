import { z } from "zod";

export const workFormatSchema = z.enum(["onsite", "remote", "hybrid"]);
export const paidStatusSchema = z.enum(["paid", "unpaid", "unknown"]);
export const cefrSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2", "native"]);
export const applicationStatusSchema = z.enum(["applied", "reviewing", "interview", "offer", "rejected", "withdrawn"]);
export const applicationNotesSchema = z.string().max(2000);
export const internshipStatusSchema = z.enum(["draft", "active", "unverified", "expired", "archived", "demo"]);
export const majorFamilySchema = z.enum(["it", "math", "economics", "marketing", "design", "management", "engineering", "law"]);

const isoDate = z.iso.date();
const httpUrl = z
  .string()
  .max(2000)
  .refine((v) => {
    if (/\s/.test(v)) return false;
    if (/^mailto:/i.test(v)) return z.email().safeParse(v.slice(7)).success;
    try {
      const url = new URL(v);
      return /^https?:\/\//i.test(v) && !!url.hostname && !url.username && !url.password;
    } catch {
      return false;
    }
  }, "URL must be a valid http(s):// URL or mailto: address");
const shortText = (max: number) => z.string().trim().max(max);

/** Schema of the AI / heuristic extraction result (snake_case, as in the spec). */
export const extractedInternshipSchema = z.object({
  company_name: shortText(160).nullable(),
  position: shortText(200).nullable(),
  description: shortText(3000).nullable(),
  city: shortText(80).nullable(),
  work_format: workFormatSchema.nullable(),
  paid_status: paidStatusSchema,
  salary: shortText(120).nullable(),
  category: shortText(60).nullable(),
  required_skills: z.array(shortText(60)).max(30),
  preferred_skills: z.array(shortText(60)).max(30),
  responsibilities: z.array(shortText(400)).max(30),
  requirements: z.array(shortText(400)).max(30),
  deadline: isoDate.nullable(),
  application_url: httpUrl.nullable(),
  source_url: httpUrl.nullable(),
  source_type: z.literal("telegram"),
  confidence: z.number().min(0).max(1),
  missing_information: z.array(z.string().max(60)).max(30),
  uncertain_fields: z.array(z.string().max(60)).max(30),
});

/** What Gemini is asked to return (subset — bookkeeping fields are computed by us). */
export const geminiExtractionSchema = extractedInternshipSchema.omit({
  source_url: true,
  source_type: true,
  missing_information: true,
});

export const importRequestSchema = z.object({
  text: z.string().trim().min(20, "too_short").max(8000, "too_long"),
  sourceUrl: z.union([httpUrl, z.literal("")]).optional().nullable(),
  publishedAt: z.union([isoDate, z.literal("")]).optional().nullable(),
});

export const eligibilitySchema = z.object({
  requiresEnrollment: z.boolean().optional(),
  minStudyYear: z.number().int().min(1).max(7).nullable().optional(),
  maxStudyYear: z.number().int().min(1).max(7).nullable().optional(),
  majorFamilies: z.array(majorFamilySchema).optional(),
  requiredLanguages: z.array(z.object({ language: z.string().min(1).max(40), level: cefrSchema })).optional(),
  notes: z.string().max(500).nullable().optional(),
});

/** Editable internship fields (admin editor + API). */
export const internshipInputSchema = z.object({
  companyName: shortText(160).min(1, "required"),
  position: shortText(200).min(1, "required"),
  description: shortText(3000),
  city: shortText(80).nullable(),
  workFormat: workFormatSchema.nullable(),
  paidStatus: paidStatusSchema,
  salary: shortText(120).nullable(),
  category: shortText(60).nullable(),
  requiredSkills: z.array(shortText(60)).max(30),
  preferredSkills: z.array(shortText(60)).max(30),
  responsibilities: z.array(shortText(400)).max(30),
  requirements: z.array(shortText(400)).max(30),
  eligibility: eligibilitySchema,
  beginnerFriendly: z.boolean(),
  deadline: isoDate.nullable(),
  applicationUrl: httpUrl.nullable(),
  sourceUrl: httpUrl.nullable(),
  publishedAt: isoDate.nullable(),
});
export type InternshipInput = z.infer<typeof internshipInputSchema>;

export const languageSkillSchema = z.object({ language: z.string().trim().min(1).max(40), level: cefrSchema });

export const profileSchema = z.object({
  fullName: shortText(120).min(2, "required"),
  email: z.union([z.email(), z.literal("")]),
  university: shortText(160),
  degree: z.enum(["bachelor", "master", "phd", "college", ""]),
  major: shortText(160),
  studyYear: z.number().int().min(1).max(7).nullable(),
  graduationYear: z.number().int().min(2000).max(2040).nullable(),
  city: shortText(80),
  technicalSkills: z.array(shortText(60)).max(60),
  softSkills: z.array(shortText(60)).max(30),
  languages: z.array(languageSkillSchema).max(10),
  careerInterests: z.array(shortText(80)).max(20),
  preferredCategories: z.array(shortText(60)).max(20),
  preferredFormats: z.array(workFormatSchema).max(3),
  weeklyStudyHours: z.number().int().min(1).max(60),
  experienceLevel: z.enum(["none", "projects", "some"]),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/* ---------------- AI outputs ---------------- */

export const roadmapAiSchema = z.object({
  weeks: z
    .array(
      z.object({
        week: z.number().int().min(1).max(12),
        goal: z.string().min(3).max(200),
        skills: z.array(z.string().max(60)).max(6),
        topics: z.array(z.string().min(2).max(200)).min(1).max(8),
        assignments: z.array(z.string().min(2).max(300)).min(1).max(6),
        checklist: z.array(z.string().min(2).max(200)).min(1).max(8),
        outcome: z.string().min(3).max(300),
      }),
    )
    .min(1)
    .max(12),
});

export const resumeAiSchema = z.object({
  detected_skills: z.array(z.string().max(60)).max(60),
  education: z.array(z.string().max(300)).max(10),
  experience: z.array(z.string().max(400)).max(15),
  projects: z.array(z.string().max(400)).max(15),
  strengths: z.array(z.string().max(300)).max(10),
  missing_information: z.array(z.string().max(300)).max(10),
  suggestions: z.array(z.string().max(400)).max(12),
  relevant_categories: z.array(z.string().max(60)).max(8),
});

export const explainRequestSchema = z.object({
  locale: z.enum(["ru", "kk", "en"]),
  position: z.string().max(200),
  companyName: z.string().max(160),
  score: z.number().int().min(0).max(100),
  matchedSkills: z.array(z.string().max(60)).max(40),
  missingRequired: z.array(z.string().max(60)).max(40),
  missingPreferred: z.array(z.string().max(60)).max(40),
  eligibility: z.enum(["eligible", "unknown", "ineligible"]),
  reasons: z.array(z.string().max(40)).max(12),
});

export const roadmapRequestSchema = z.object({
  locale: z.enum(["ru", "kk", "en"]),
  targetTitle: z.string().max(240),
  skills: z.array(z.string().max(60)).min(1).max(8),
  weeks: z.number().int().min(1).max(12),
  hoursPerWeek: z.number().int().min(1).max(60),
  experienceLevel: z.enum(["none", "projects", "some"]),
});
