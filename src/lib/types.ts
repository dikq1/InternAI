/**
 * Core domain types for InternAI KZ.
 * Shared by UI, matching engine, repositories and API routes.
 */

export type Locale = "ru" | "kk" | "en";

export type WorkFormat = "onsite" | "remote" | "hybrid";
export type PaidStatus = "paid" | "unpaid" | "unknown";
export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | "native";

/** Public lifecycle states. `draft` and `archived` are admin-only. */
export type InternshipStatus =
  | "draft"
  | "active"
  | "unverified"
  | "expired"
  | "archived"
  | "demo";

export type SourceType =
  | "telegram"
  | "career_center"
  | "company_site"
  | "manual"
  | "demo";

export type MajorFamily =
  | "it"
  | "math"
  | "economics"
  | "marketing"
  | "design"
  | "management"
  | "engineering"
  | "law";

export interface LanguageSkill {
  language: string;
  level: CefrLevel;
}

export interface Eligibility {
  /** Student must be currently enrolled (not yet graduated). */
  requiresEnrollment?: boolean;
  minStudyYear?: number | null;
  maxStudyYear?: number | null;
  /** Allowed major families. Empty / undefined = any major. */
  majorFamilies?: MajorFamily[];
  requiredLanguages?: LanguageSkill[];
  /** Free text conditions shown to the student as-is. */
  notes?: string | null;
}

export interface Internship {
  id: string;
  companyName: string;
  position: string;
  description: string;
  city: string | null;
  workFormat: WorkFormat | null;
  paidStatus: PaidStatus;
  /** Only filled when the source explicitly states an amount. */
  salary: string | null;
  category: string | null;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  requirements: string[];
  eligibility: Eligibility;
  beginnerFriendly: boolean;
  /** ISO date (YYYY-MM-DD) or null when unknown. */
  deadline: string | null;
  applicationUrl: string | null;
  sourceUrl: string | null;
  sourceType: SourceType;
  sourceName: string | null;
  /** When the original announcement was published (ISO date). */
  publishedAt: string | null;
  status: InternshipStatus;
  /** True for synthetic demo listings. Always shown with a "Демо-вакансия" label. */
  isSynthetic: boolean;
  rawText?: string | null;
  contentHash?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  university: string;
  degree: "bachelor" | "master" | "phd" | "college" | "";
  major: string;
  studyYear: number | null;
  graduationYear: number | null;
  city: string;
  technicalSkills: string[];
  softSkills: string[];
  languages: LanguageSkill[];
  careerInterests: string[];
  preferredCategories: string[];
  preferredFormats: WorkFormat[];
  /** Weekly hours available for learning; used by the roadmap. */
  weeklyStudyHours: number;
  experienceLevel: "none" | "projects" | "some";
  resumeFileName: string | null;
  onboardingCompleted: boolean;
  isSynthetic?: boolean;
  updatedAt: string;
}

/**
 * Application tracking. A record means the student confirmed that they
 * applied to the employer themselves — InternAI KZ never submits applications.
 */
export type ApplicationStatus =
  | "applied" // Отклик отправлен
  | "reviewing" // На рассмотрении
  | "interview" // Приглашение на собеседование
  | "offer" // Получен оффер
  | "rejected" // Отказ
  | "withdrawn"; // Отозван

/** Listing details captured when the student marks it applied, so the card stays readable later. */
export interface InternshipSnapshot {
  companyName: string;
  position: string;
  deadline: string | null;
  applicationUrl: string | null;
  sourceUrl: string | null;
}

export interface ApplicationRecord {
  id: string;
  internshipId: string;
  status: ApplicationStatus;
  /** When the student marked the application as sent (ISO). */
  appliedAt: string;
  notes: string;
  snapshot: InternshipSnapshot | null;
  createdAt: string;
  updatedAt: string;
}

/* ---------------- Matching ---------------- */

export interface ScoreComponents {
  skills: number;
  semantic: number | null;
  category: number;
  location: number;
  format: number;
}

export type EligibilityStatus = "eligible" | "unknown" | "ineligible";

export type EligibilityIssueCode =
  | "not_enrolled"
  | "study_year_too_low"
  | "study_year_too_high"
  | "major_mismatch"
  | "language_missing"
  | "language_level_low"
  | "study_year_unknown"
  | "major_unknown"
  | "graduation_unknown";

export interface EligibilityIssue {
  code: EligibilityIssueCode;
  /** Hard = disqualifying; soft = information is missing. */
  severity: "hard" | "soft";
  params?: Record<string, string | number>;
}

export interface PartialSkillMatch {
  skill: string;
  via: string;
  credit: number;
}

export type ReasonCode =
  | "skills_strong"
  | "skills_partial"
  | "skills_weak"
  | "skills_unspecified"
  | "category_preferred"
  | "category_related"
  | "category_other"
  | "location_same_city"
  | "location_remote"
  | "location_other_city"
  | "location_unknown"
  | "format_preferred"
  | "format_not_preferred"
  | "format_unknown"
  | "semantic_high";

export interface MatchResult {
  internshipId: string;
  /** 0..100 integer. This is a compatibility score, not a hiring probability. */
  score: number;
  components: ScoreComponents;
  weights: Record<keyof ScoreComponents, number>;
  matchedSkills: string[];
  matchedPreferred: string[];
  partialMatches: PartialSkillMatch[];
  missingRequired: string[];
  missingPreferred: string[];
  requiredCoverage: { matched: number; total: number };
  eligibility: { status: EligibilityStatus; issues: EligibilityIssue[] };
  reasons: ReasonCode[];
}

/* ---------------- Roadmap ---------------- */

export interface RoadmapTask {
  id: string;
  title: string;
  done: boolean;
}

export interface RoadmapWeek {
  week: number;
  goal: string;
  skills: string[];
  topics: string[];
  assignments: string[];
  checklist: RoadmapTask[];
  outcome: string;
  resources: { title: string; url: string }[];
}

export interface Roadmap {
  id: string;
  internshipId: string | null;
  targetTitle: string;
  skills: string[];
  weeks: RoadmapWeek[];
  hoursPerWeek: number;
  engine: "deterministic" | "gemini";
  createdAt: string;
}

/* ---------------- Resume ---------------- */

export interface ResumeAnalysis {
  id: string;
  fileName: string | null;
  detectedSkills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  strengths: string[];
  missingInformation: string[];
  suggestions: string[];
  relevantCategories: string[];
  engine: "deterministic" | "gemini";
  createdAt: string;
}

/* ---------------- Telegram import ---------------- */

export interface ExtractedInternship {
  company_name: string | null;
  position: string | null;
  description: string | null;
  city: string | null;
  work_format: WorkFormat | null;
  paid_status: PaidStatus;
  salary: string | null;
  category: string | null;
  required_skills: string[];
  preferred_skills: string[];
  responsibilities: string[];
  requirements: string[];
  deadline: string | null;
  application_url: string | null;
  source_url: string | null;
  source_type: "telegram";
  confidence: number;
  missing_information: string[];
  uncertain_fields: string[];
}

export type ImportStatus = "draft" | "published" | "rejected" | "duplicate";

export interface ImportRecord {
  id: string;
  rawText: string;
  sourceUrl: string | null;
  publishedAt: string | null;
  contentHash: string;
  engine: "gemini" | "heuristic";
  extracted: ExtractedInternship;
  internshipId: string | null;
  status: ImportStatus;
  createdAt: string;
}
