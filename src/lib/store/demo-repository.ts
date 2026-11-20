/**
 * Demo repository: synthetic seed data + localStorage persistence.
 * Works fully offline. Nothing leaves the browser.
 */
import { addApplication, migrateApplications, patchApplication, type ApplicationPatch } from "../applications";
import { DEMO_INTERNSHIPS } from "../demo/internships";
import { DEMO_STUDENTS } from "../demo/students";
import { findDuplicate } from "../extraction/dedupe";
import { contentHash } from "../extraction/text-utils";
import { emptyProfile } from "../profile";
import { DEMO_COOKIE } from "../supabase/config";
import type { ApplicationRecord, ImportRecord, Internship, ResumeAnalysis, Roadmap, StudentProfile } from "../types";
import type { CreateInternshipArgs, CreateResult, CustomCategory, Repository, Snapshot } from "./types";

const DB_KEY = "internai:demo:v1";
const SESSION_KEY = "internai:demo:student";
export const CUSTOM_STUDENT_ID = "demo-custom";

interface PerStudent {
  saved: string[];
  applications: Record<string, ApplicationRecord>;
  roadmaps: Roadmap[];
  resume: ResumeAnalysis | null;
  feedback: Record<string, "up" | "down">;
}

interface DemoDB {
  v: 1;
  profiles: Record<string, StudentProfile>;
  created: Internship[];
  overrides: Record<string, Partial<Internship> & { deleted?: boolean }>;
  imports: ImportRecord[];
  categories: CustomCategory[];
  perStudent: Record<string, PerStudent>;
}

const emptyDB = (): DemoDB => ({ v: 1, profiles: {}, created: [], overrides: {}, imports: [], categories: [], perStudent: {} });

function read(): DemoDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDB();
    const db = JSON.parse(raw) as DemoDB;
    return db.v === 1 ? { ...emptyDB(), ...db } : emptyDB();
  } catch {
    return emptyDB();
  }
}

function write(db: DemoDB) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    /* quota or disabled storage: demo keeps working in memory for this page */
  }
}

/* ---------------- session helpers ---------------- */

export function startDemoSession(studentId: string) {
  try {
    localStorage.setItem(SESSION_KEY, studentId);
  } catch {
    /* ignore */
  }
  document.cookie = `${DEMO_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

export function endDemoSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  document.cookie = `${DEMO_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function activeDemoStudent(): string | null {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    const cookie = document.cookie.split("; ").some((c) => c === `${DEMO_COOKIE}=1`);
    return id && cookie ? id : null;
  } catch {
    return null;
  }
}

export function resetDemoData() {
  try {
    localStorage.removeItem(DB_KEY);
  } catch {
    /* ignore */
  }
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/* ---------------- repository ---------------- */

export class DemoRepository implements Repository {
  readonly mode: "demo" | "public";
  constructor(
    private studentId: string,
    mode: "demo" | "public" = "demo",
  ) {
    this.mode = mode;
  }

  /** Data of the active demo student only — other students' records are never returned. */
  private student(db: DemoDB): PerStudent {
    const s = (db.perStudent[this.studentId] ??= { saved: [], applications: {}, roadmaps: [], resume: null, feedback: {} });
    // upgrade records saved by older versions of the demo
    const m = migrateApplications(s.applications as Record<string, unknown>, s.saved);
    if (m.changed) {
      s.applications = m.apps;
      s.saved = m.saved;
    }
    return s;
  }

  private internships(db: DemoDB): Internship[] {
    const seed = DEMO_INTERNSHIPS.map((i) => {
      const o = db.overrides[i.id];
      return o ? ({ ...i, ...o } as Internship & { deleted?: boolean }) : i;
    });
    const created = db.created.map((i) => {
      const o = db.overrides[i.id];
      return o ? ({ ...i, ...o } as Internship & { deleted?: boolean }) : i;
    });
    return [...created, ...seed].filter((i) => !(i as { deleted?: boolean }).deleted);
  }

  private profile(db: DemoDB): StudentProfile {
    if (db.profiles[this.studentId]) return db.profiles[this.studentId];
    const seed = DEMO_STUDENTS.find((s) => s.id === this.studentId);
    return seed ?? { ...emptyProfile(this.studentId), isSynthetic: true };
  }

  async load(): Promise<Snapshot> {
    const db = read();
    const s = this.student(db);
    return {
      user: { id: this.studentId, email: null, role: "admin" },
      profile: this.profile(db),
      internships: this.internships(db),
      saved: s.saved,
      applications: s.applications,
      roadmaps: s.roadmaps,
      resumeAnalysis: s.resume,
      imports: db.imports,
      customCategories: db.categories,
      feedback: s.feedback,
    };
  }

  private mutate(fn: (db: DemoDB) => void) {
    const db = read();
    fn(db);
    write(db);
  }

  async saveProfile(p: StudentProfile) {
    const next = { ...p, id: this.studentId, updatedAt: new Date().toISOString() };
    this.mutate((db) => {
      db.profiles[this.studentId] = next;
    });
    return next;
  }

  async setSaved(id: string, saved: boolean) {
    this.mutate((db) => {
      const s = this.student(db);
      s.saved = saved ? [...new Set([id, ...s.saved])] : s.saved.filter((x) => x !== id);
    });
  }

  async markApplied(internship: Internship): Promise<ApplicationRecord> {
    let record!: ApplicationRecord;
    this.mutate((db) => {
      const s = this.student(db);
      const r = addApplication(s.applications, internship, uid("app"));
      s.applications = r.apps;
      record = r.record;
    });
    return record;
  }

  async updateApplication(id: string, patch: ApplicationPatch) {
    this.mutate((db) => {
      const s = this.student(db);
      if (s.applications[id]) s.applications[id] = patchApplication(s.applications[id], patch);
    });
  }

  async removeApplication(id: string) {
    this.mutate((db) => {
      delete this.student(db).applications[id];
    });
  }

  async saveRoadmap(r: Roadmap) {
    this.mutate((db) => {
      const s = this.student(db);
      s.roadmaps = [r, ...s.roadmaps.filter((x) => x.id !== r.id)].slice(0, 10);
    });
  }

  async setRoadmapTask(roadmapId: string, taskId: string, done: boolean) {
    this.mutate((db) => {
      const r = this.student(db).roadmaps.find((x) => x.id === roadmapId);
      for (const w of r?.weeks ?? []) for (const t of w.checklist) if (t.id === taskId) t.done = done;
    });
  }

  async deleteRoadmap(id: string) {
    this.mutate((db) => {
      const s = this.student(db);
      s.roadmaps = s.roadmaps.filter((x) => x.id !== id);
    });
  }

  async saveResume(a: ResumeAnalysis) {
    // demo mode stores only the analysis, never the file itself
    this.mutate((db) => {
      this.student(db).resume = a;
      const p = this.profile(db);
      db.profiles[this.studentId] = { ...p, resumeFileName: a.fileName ?? "resume.txt" };
    });
  }

  async deleteResume() {
    this.mutate((db) => {
      this.student(db).resume = null;
      const p = this.profile(db);
      db.profiles[this.studentId] = { ...p, resumeFileName: null };
    });
  }

  async setFeedback(id: string, v: "up" | "down") {
    this.mutate((db) => {
      this.student(db).feedback[id] = v;
    });
  }

  async createInternship(args: CreateInternshipArgs): Promise<CreateResult> {
    const db = read();
    const all = this.internships(db);
    if (args.import && !args.force) {
      const dup = findDuplicate(
        { text: args.import.rawText, sourceUrl: args.input.sourceUrl },
        all.filter((i) => i.rawText || i.sourceUrl).map((i) => ({ id: i.id, rawText: i.rawText, sourceUrl: i.sourceUrl, contentHash: i.contentHash })),
      );
      if (dup) return { ok: false, duplicate: dup };
    }
    const now = new Date().toISOString();
    const internship: Internship = {
      id: uid("imp"),
      ...args.input,
      description: args.input.description,
      sourceType: args.import ? "telegram" : "manual",
      sourceName: args.import ? "Telegram" : null,
      status: args.status,
      isSynthetic: false,
      rawText: args.import?.rawText ?? null,
      contentHash: args.import ? contentHash(args.import.rawText) : null,
      createdAt: now,
      updatedAt: now,
    };
    db.created.unshift(internship);
    if (args.import) {
      db.imports.unshift({
        id: uid("log"),
        rawText: args.import.rawText,
        sourceUrl: args.input.sourceUrl,
        publishedAt: args.input.publishedAt,
        contentHash: internship.contentHash!,
        engine: args.import.engine,
        extracted: args.import.extracted,
        internshipId: internship.id,
        status: args.status === "draft" ? "draft" : "published",
        createdAt: now,
      });
    }
    write(db);
    return { ok: true, internship };
  }

  async updateInternship(id: string, patch: Partial<Internship>) {
    this.mutate((db) => {
      const created = db.created.find((i) => i.id === id);
      if (created) Object.assign(created, patch, { updatedAt: new Date().toISOString() });
      else db.overrides[id] = { ...db.overrides[id], ...patch, updatedAt: new Date().toISOString() };
    });
  }

  async setInternshipStatus(id: string, status: Internship["status"]) {
    await this.updateInternship(id, { status });
    this.mutate((db) => {
      const imp = db.imports.find((i) => i.internshipId === id);
      if (imp && status === "active") imp.status = "published";
    });
  }

  async deleteInternship(id: string) {
    this.mutate((db) => {
      if (db.created.some((i) => i.id === id)) db.created = db.created.filter((i) => i.id !== id);
      else db.overrides[id] = { ...db.overrides[id], deleted: true };
      for (const s of Object.values(db.perStudent)) s.saved = s.saved.filter((x) => x !== id);
    });
  }

  async addCategory(label: string) {
    const clean = label.trim().slice(0, 60);
    if (!clean) return;
    this.mutate((db) => {
      const id = `custom-${clean.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}`;
      if (!db.categories.some((c) => c.id === id)) db.categories.push({ id, label: clean });
    });
  }

  async removeCategory(id: string) {
    this.mutate((db) => {
      db.categories = db.categories.filter((c) => c.id !== id);
    });
  }

  async deleteAllData() {
    this.mutate((db) => {
      delete db.perStudent[this.studentId];
      delete db.profiles[this.studentId];
    });
  }
}
