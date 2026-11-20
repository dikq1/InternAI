import type { ApplicationPatch } from "../applications";
import type { DuplicateMatch } from "../extraction/dedupe";
import type { InternshipInput } from "../schemas";
import type {
  ApplicationRecord,
  ExtractedInternship,
  ImportRecord,
  Internship,
  InternshipStatus,
  ResumeAnalysis,
  Roadmap,
  StudentProfile,
} from "../types";

export type Mode = "demo" | "supabase" | "public";

export interface SessionInfo {
  id: string;
  email: string | null;
  role: "student" | "admin";
}

export interface CustomCategory {
  id: string;
  label: string;
}

export interface Snapshot {
  user: SessionInfo | null;
  profile: StudentProfile | null;
  internships: Internship[];
  saved: string[];
  applications: Record<string, ApplicationRecord>;
  roadmaps: Roadmap[];
  resumeAnalysis: ResumeAnalysis | null;
  imports: ImportRecord[];
  customCategories: CustomCategory[];
  feedback: Record<string, "up" | "down">;
}

export const EMPTY_SNAPSHOT: Snapshot = {
  user: null,
  profile: null,
  internships: [],
  saved: [],
  applications: {},
  roadmaps: [],
  resumeAnalysis: null,
  imports: [],
  customCategories: [],
  feedback: {},
};

export interface CreateInternshipArgs {
  input: InternshipInput;
  status: "draft" | "active" | "unverified";
  import?: { rawText: string; engine: "gemini" | "heuristic"; extracted: ExtractedInternship };
  force?: boolean;
}

export type CreateResult = { ok: true; internship: Internship } | { ok: false; duplicate?: DuplicateMatch; error?: string };

/** One interface, two implementations (demo/localStorage and Supabase). */
export interface Repository {
  mode: Mode;
  load(): Promise<Snapshot>;
  saveProfile(p: StudentProfile): Promise<StudentProfile>;
  setSaved(internshipId: string, saved: boolean): Promise<void>;
  /** Student confirms they applied externally. Idempotent: never creates a duplicate. */
  markApplied(internship: Internship): Promise<ApplicationRecord>;
  updateApplication(internshipId: string, patch: ApplicationPatch): Promise<void>;
  removeApplication(internshipId: string): Promise<void>;
  saveRoadmap(r: Roadmap): Promise<void>;
  setRoadmapTask(roadmapId: string, taskId: string, done: boolean): Promise<void>;
  deleteRoadmap(id: string): Promise<void>;
  saveResume(a: ResumeAnalysis, file: File | null): Promise<void>;
  deleteResume(): Promise<void>;
  setFeedback(internshipId: string, v: "up" | "down"): Promise<void>;
  createInternship(args: CreateInternshipArgs): Promise<CreateResult>;
  updateInternship(id: string, patch: Partial<InternshipInput>): Promise<void>;
  setInternshipStatus(id: string, status: InternshipStatus): Promise<void>;
  deleteInternship(id: string): Promise<void>;
  addCategory(label: string): Promise<void>;
  removeCategory(id: string): Promise<void>;
  deleteAllData(): Promise<void>;
}
