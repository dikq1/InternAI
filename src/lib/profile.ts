import type { StudentProfile } from "./types";

const CHECKS: { key: string; weight: number; ok: (p: StudentProfile) => boolean }[] = [
  { key: "fullName", weight: 10, ok: (p) => p.fullName.trim().length > 1 },
  { key: "university", weight: 10, ok: (p) => !!p.university.trim() },
  { key: "major", weight: 10, ok: (p) => !!p.major.trim() },
  { key: "studyYear", weight: 5, ok: (p) => p.studyYear != null },
  { key: "graduationYear", weight: 5, ok: (p) => p.graduationYear != null },
  { key: "city", weight: 5, ok: (p) => !!p.city.trim() },
  { key: "technicalSkills", weight: 20, ok: (p) => p.technicalSkills.length >= 3 },
  { key: "softSkills", weight: 5, ok: (p) => p.softSkills.length > 0 },
  { key: "languages", weight: 5, ok: (p) => p.languages.length > 0 },
  { key: "careerInterests", weight: 5, ok: (p) => p.careerInterests.length > 0 || p.preferredCategories.length > 0 },
  { key: "preferredCategories", weight: 10, ok: (p) => p.preferredCategories.length > 0 },
  { key: "preferredFormats", weight: 5, ok: (p) => p.preferredFormats.length > 0 },
  { key: "resume", weight: 5, ok: (p) => !!p.resumeFileName },
];

export function profileCompletion(p: StudentProfile | null | undefined): { percent: number; missing: string[] } {
  if (!p) return { percent: 0, missing: CHECKS.map((c) => c.key) };
  const total = CHECKS.reduce((s, c) => s + c.weight, 0);
  const got = CHECKS.filter((c) => c.ok(p)).reduce((s, c) => s + c.weight, 0);
  return { percent: Math.round((got / total) * 100), missing: CHECKS.filter((c) => !c.ok(p)).map((c) => c.key) };
}

export function emptyProfile(id: string, email = ""): StudentProfile {
  return {
    id,
    fullName: "",
    email,
    university: "",
    degree: "",
    major: "",
    studyYear: null,
    graduationYear: null,
    city: "",
    technicalSkills: [],
    softSkills: [],
    languages: [],
    careerInterests: [],
    preferredCategories: [],
    preferredFormats: [],
    weeklyStudyHours: 6,
    experienceLevel: "none",
    resumeFileName: null,
    onboardingCompleted: false,
    updatedAt: new Date().toISOString(),
  };
}
