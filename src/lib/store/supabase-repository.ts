/**
 * Supabase repository. Student data is read/written directly with the
 * browser client (anon key + session) and protected by RLS. Shared
 * internship writes go through admin-only route handlers.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { emptyProfile } from "../profile";
import { RESUME_BUCKET } from "../supabase/config";
import { profileToRow, rowToInternship, rowToProfile, rowToRoadmap } from "../supabase/mappers";
import type { InternshipInput } from "../schemas";
import { isApplicationStatus, snapshotOf, type ApplicationPatch } from "../applications";
import type { ApplicationRecord, Internship, InternshipStatus, ResumeAnalysis, Roadmap, StudentProfile } from "../types";
import { EMPTY_SNAPSHOT, type CreateInternshipArgs, type CreateResult, type Repository, type SessionInfo, type Snapshot } from "./types";

interface ApplicationRow {
  id: string;
  internship_id: string;
  status: ApplicationRecord["status"];
  applied_at: string | null;
  notes: string | null;
  internship_snapshot: ApplicationRecord["snapshot"];
  created_at: string;
  updated_at: string;
}

function rowToApplication(a: ApplicationRow): ApplicationRecord {
  return {
    id: a.id,
    internshipId: a.internship_id,
    status: a.status,
    appliedAt: a.applied_at ?? a.created_at,
    notes: a.notes ?? "",
    snapshot: a.internship_snapshot ?? null,
    createdAt: a.created_at,
    updatedAt: a.updated_at,
  };
}

async function api(path: string, init: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "content-type": "application/json", ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

export class SupabaseRepository implements Repository {
  readonly mode: "supabase" | "public";
  constructor(
    private sb: SupabaseClient,
    private session: SessionInfo | null,
  ) {
    this.mode = session ? "supabase" : "public";
  }

  private get uid(): string {
    if (!this.session) throw new Error("unauthenticated");
    return this.session.id;
  }

  async load(): Promise<Snapshot> {
    const { data: pub } = await this.sb.from("internships").select("*").in("status", ["active", "unverified", "expired", "demo"]).order("published_at", { ascending: false }).limit(500);
    let internships: Internship[] = (pub ?? []).map(rowToInternship);
    if (!this.session) return { ...EMPTY_SNAPSHOT, internships };

    const uid = this.session.id;
    if (this.session.role === "admin") {
      const r = await api("/api/admin/internships", { method: "GET" });
      if (r.ok) internships = r.body.internships;
    }
    const [profileQ, savedQ, appsQ, roadmapsQ, tasksQ, resumeQ, feedbackQ] = await Promise.all([
      this.sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
      this.sb.from("saved_internships").select("internship_id").eq("profile_id", uid),
      this.sb.from("applications").select("*").eq("profile_id", uid),
      this.sb.from("learning_roadmaps").select("*").eq("profile_id", uid).order("created_at", { ascending: false }).limit(10),
      this.sb.from("roadmap_tasks").select("id, roadmap_id, done").eq("profile_id", uid),
      this.sb.from("resume_analyses").select("*").eq("profile_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      this.sb.from("recommendation_feedback").select("internship_id, helpful").eq("profile_id", uid),
    ]);

    const doneMap = new Map((tasksQ.data ?? []).map((t) => [t.id as string, !!t.done]));
    const roadmaps: Roadmap[] = (roadmapsQ.data ?? []).map((r) => {
      const rm = rowToRoadmap(r);
      for (const w of rm.weeks) for (const t of w.checklist) t.done = doneMap.get(t.id) ?? t.done;
      return rm;
    });
    const applications: Record<string, ApplicationRecord> = {};
    for (const a of appsQ.data ?? []) if (isApplicationStatus(a.status)) applications[a.internship_id] = rowToApplication(a);

    return {
      ...EMPTY_SNAPSHOT,
      user: this.session,
      profile: profileQ.data ? rowToProfile(profileQ.data, this.session.email ?? "") : emptyProfile(uid, this.session.email ?? ""),
      internships,
      saved: (savedQ.data ?? []).map((s) => s.internship_id),
      applications,
      roadmaps,
      resumeAnalysis: resumeQ.data ? ({ ...(resumeQ.data.analysis as ResumeAnalysis), id: resumeQ.data.id, fileName: resumeQ.data.file_name } as ResumeAnalysis) : null,
      feedback: Object.fromEntries((feedbackQ.data ?? []).map((f) => [f.internship_id, f.helpful ? "up" : "down"])),
    };
  }

  async saveProfile(p: StudentProfile) {
    const { data, error } = await this.sb.from("profiles").update(profileToRow(p)).eq("id", this.uid).select("*").single();
    if (error) throw error;
    return rowToProfile(data, p.email);
  }

  async setSaved(id: string, saved: boolean) {
    if (saved) await this.sb.from("saved_internships").upsert({ profile_id: this.uid, internship_id: id });
    else await this.sb.from("saved_internships").delete().eq("profile_id", this.uid).eq("internship_id", id);
  }

  async markApplied(internship: Internship): Promise<ApplicationRecord> {
    // unique (profile_id, internship_id) + ignoreDuplicates: a second click never creates a duplicate
    // or resets an existing record's status/date
    const row = { profile_id: this.uid, internship_id: internship.id, status: "applied", internship_snapshot: snapshotOf(internship) };
    const ins = await this.sb.from("applications").upsert(row, { onConflict: "profile_id,internship_id", ignoreDuplicates: true });
    if (ins.error) throw new Error(ins.error.message);
    const { data, error } = await this.sb.from("applications").select("*").eq("profile_id", this.uid).eq("internship_id", internship.id).single();
    if (error || !data) throw new Error(error?.message ?? "not_found");
    return rowToApplication(data);
  }

  async updateApplication(id: string, patch: ApplicationPatch) {
    const update: Record<string, unknown> = {};
    if (patch.status && isApplicationStatus(patch.status)) update.status = patch.status;
    if (patch.notes !== undefined) update.notes = patch.notes.slice(0, 2000);
    if (!Object.keys(update).length) return;
    const { error } = await this.sb.from("applications").update(update).eq("profile_id", this.uid).eq("internship_id", id);
    if (error) throw new Error(error.message);
  }

  async removeApplication(id: string) {
    const { error } = await this.sb.from("applications").delete().eq("profile_id", this.uid).eq("internship_id", id);
    if (error) throw new Error(error.message);
  }

  async saveRoadmap(r: Roadmap) {
    const isUuid = /^[0-9a-f-]{36}$/i.test(r.internshipId ?? "");
    const { data, error } = await this.sb
      .from("learning_roadmaps")
      .insert({ profile_id: this.uid, internship_id: isUuid ? r.internshipId : null, target_title: r.targetTitle, skills: r.skills, plan: r.weeks, hours_per_week: r.hoursPerWeek, engine: r.engine })
      .select("id")
      .single();
    if (error) throw error;
    const tasks = r.weeks.flatMap((w) => w.checklist.map((t, i) => ({ id: t.id, roadmap_id: data.id, profile_id: this.uid, week: w.week, position: i, title: t.title, done: t.done })));
    if (tasks.length) await this.sb.from("roadmap_tasks").insert(tasks);
    r.id = data.id;
  }

  async setRoadmapTask(_roadmapId: string, taskId: string, done: boolean) {
    await this.sb.from("roadmap_tasks").update({ done }).eq("id", taskId).eq("profile_id", this.uid);
  }

  async deleteRoadmap(id: string) {
    await this.sb.from("learning_roadmaps").delete().eq("id", id).eq("profile_id", this.uid);
  }

  async saveResume(a: ResumeAnalysis, file: File | null) {
    let path: string | null = null;
    if (file) {
      path = `${this.uid}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, "_").slice(0, 80)}`;
      const up = await this.sb.storage.from(RESUME_BUCKET).upload(path, file, { contentType: "application/pdf", upsert: false });
      if (up.error) throw up.error;
    }
    await this.sb.from("resume_analyses").insert({ profile_id: this.uid, file_path: path, file_name: a.fileName, analysis: a, engine: a.engine, consent_at: new Date().toISOString() });
    await this.sb.from("profiles").update({ resume_file_name: a.fileName ?? "resume.txt" }).eq("id", this.uid);
  }

  async deleteResume() {
    const { data: files } = await this.sb.storage.from(RESUME_BUCKET).list(this.uid);
    if (files?.length) await this.sb.storage.from(RESUME_BUCKET).remove(files.map((f) => `${this.uid}/${f.name}`));
    await this.sb.from("resume_analyses").delete().eq("profile_id", this.uid);
    await this.sb.from("profiles").update({ resume_file_name: null }).eq("id", this.uid);
  }

  async setFeedback(id: string, v: "up" | "down") {
    await this.sb.from("recommendation_feedback").upsert({ profile_id: this.uid, internship_id: id, helpful: v === "up" }, { onConflict: "profile_id,internship_id" });
  }

  async createInternship(args: CreateInternshipArgs): Promise<CreateResult> {
    const r = await api("/api/admin/internships", { method: "POST", body: JSON.stringify({ internship: args.input, status: args.status, import: args.import, force: args.force }) });
    if (r.ok) return { ok: true, internship: r.body.internship };
    if (r.status === 409) return { ok: false, duplicate: r.body.duplicate };
    return { ok: false, error: r.body.error ?? "error" };
  }

  async updateInternship(id: string, patch: Partial<InternshipInput>) {
    const r = await api(`/api/admin/internships/${id}`, { method: "PATCH", body: JSON.stringify({ patch }) });
    if (!r.ok) throw new Error(r.body.error ?? "error");
  }

  async setInternshipStatus(id: string, status: InternshipStatus) {
    const r = await api(`/api/admin/internships/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    if (!r.ok) throw new Error(r.body.error ?? "error");
  }

  async deleteInternship(id: string) {
    const r = await api(`/api/admin/internships/${id}`, { method: "DELETE" });
    if (!r.ok) throw new Error(r.body.error ?? "error");
  }

  async addCategory() {
    // Custom categories are a demo-only feature in this MVP (see PROGRESS.md).
  }

  async removeCategory() {}

  async deleteAllData() {
    const r = await api("/api/account", { method: "DELETE" });
    if (!r.ok) throw new Error(r.body.error ?? "error");
  }
}
