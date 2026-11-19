/** Map between Postgres rows (snake_case) and domain objects. */
import type { InternshipInput } from "../schemas";
import type { Internship, InternshipStatus, Roadmap, StudentProfile } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;

export function rowToInternship(r: Row): Internship {
  return {
    id: r.id,
    companyName: r.company_name,
    position: r.position,
    description: r.description ?? "",
    city: r.city,
    workFormat: r.work_format,
    paidStatus: r.paid_status ?? "unknown",
    salary: r.salary,
    category: r.category,
    requiredSkills: r.required_skills ?? [],
    preferredSkills: r.preferred_skills ?? [],
    responsibilities: r.responsibilities ?? [],
    requirements: r.requirements ?? [],
    eligibility: r.eligibility ?? {},
    beginnerFriendly: !!r.beginner_friendly,
    deadline: r.deadline,
    applicationUrl: r.application_url,
    sourceUrl: r.source_url,
    sourceType: r.source_type ?? "manual",
    sourceName: r.source_name,
    publishedAt: r.published_at,
    status: r.status,
    isSynthetic: !!r.is_synthetic,
    rawText: r.raw_text ?? null,
    contentHash: r.content_hash ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function internshipInputToRow(i: Partial<InternshipInput>): Row {
  const map: [keyof InternshipInput, string][] = [
    ["companyName", "company_name"],
    ["position", "position"],
    ["description", "description"],
    ["city", "city"],
    ["workFormat", "work_format"],
    ["paidStatus", "paid_status"],
    ["salary", "salary"],
    ["category", "category"],
    ["requiredSkills", "required_skills"],
    ["preferredSkills", "preferred_skills"],
    ["responsibilities", "responsibilities"],
    ["requirements", "requirements"],
    ["eligibility", "eligibility"],
    ["beginnerFriendly", "beginner_friendly"],
    ["deadline", "deadline"],
    ["applicationUrl", "application_url"],
    ["sourceUrl", "source_url"],
    ["publishedAt", "published_at"],
  ];
  const row: Row = {};
  for (const [k, col] of map) if (i[k] !== undefined) row[col] = i[k];
  return row;
}

export function rowToProfile(r: Row, email: string): StudentProfile {
  return {
    id: r.id,
    fullName: r.full_name ?? "",
    email: r.email ?? email,
    university: r.university ?? "",
    degree: r.degree ?? "",
    major: r.major ?? "",
    studyYear: r.study_year,
    graduationYear: r.graduation_year,
    city: r.city ?? "",
    technicalSkills: r.technical_skills ?? [],
    softSkills: r.soft_skills ?? [],
    languages: r.languages ?? [],
    careerInterests: r.career_interests ?? [],
    preferredCategories: r.preferred_categories ?? [],
    preferredFormats: r.preferred_formats ?? [],
    weeklyStudyHours: r.weekly_study_hours ?? 6,
    experienceLevel: r.experience_level ?? "none",
    resumeFileName: r.resume_file_name,
    onboardingCompleted: !!r.onboarding_completed,
    updatedAt: r.updated_at,
  };
}

export function profileToRow(p: StudentProfile): Row {
  return {
    full_name: p.fullName,
    university: p.university,
    degree: p.degree,
    major: p.major,
    study_year: p.studyYear,
    graduation_year: p.graduationYear,
    city: p.city,
    technical_skills: p.technicalSkills,
    soft_skills: p.softSkills,
    languages: p.languages,
    career_interests: p.careerInterests,
    preferred_categories: p.preferredCategories,
    preferred_formats: p.preferredFormats,
    weekly_study_hours: p.weeklyStudyHours,
    experience_level: p.experienceLevel,
    resume_file_name: p.resumeFileName,
    onboarding_completed: p.onboardingCompleted,
  };
}

export function rowToRoadmap(r: Row): Roadmap {
  return {
    id: r.id,
    internshipId: r.internship_id,
    targetTitle: r.target_title,
    skills: r.skills ?? [],
    weeks: r.plan ?? [],
    hoursPerWeek: r.hours_per_week,
    engine: r.engine,
    createdAt: r.created_at,
  };
}

export const ADMIN_STATUSES: InternshipStatus[] = ["draft", "active", "unverified", "expired", "archived"];
