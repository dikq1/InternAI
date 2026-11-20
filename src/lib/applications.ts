/**
 * Application tracker logic shared by the demo and Supabase repositories
 * and the UI (pure functions, unit-tested).
 */
import type { ApplicationRecord, ApplicationStatus, Internship, InternshipSnapshot } from "./types";

export const APPLICATION_STATUSES: ApplicationStatus[] = ["applied", "reviewing", "interview", "offer", "rejected", "withdrawn"];
export const MAX_NOTES = 2000;

export function isApplicationStatus(v: unknown): v is ApplicationStatus {
  return typeof v === "string" && (APPLICATION_STATUSES as string[]).includes(v);
}

export function snapshotOf(i: Pick<Internship, "companyName" | "position" | "deadline" | "applicationUrl" | "sourceUrl">): InternshipSnapshot {
  return { companyName: i.companyName, position: i.position, deadline: i.deadline, applicationUrl: i.applicationUrl, sourceUrl: i.sourceUrl };
}

export function newApplication(internship: Internship, id: string, now: Date = new Date()): ApplicationRecord {
  const ts = now.toISOString();
  return { id, internshipId: internship.id, status: "applied", appliedAt: ts, notes: "", snapshot: snapshotOf(internship), createdAt: ts, updatedAt: ts };
}

/**
 * Create the record unless one already exists for this internship.
 * Returns the (possibly existing) record and whether it was created.
 */
export function addApplication(
  apps: Record<string, ApplicationRecord>,
  internship: Internship,
  id: string,
  now: Date = new Date(),
): { apps: Record<string, ApplicationRecord>; record: ApplicationRecord; created: boolean } {
  const existing = apps[internship.id];
  if (existing) return { apps, record: existing, created: false };
  const record = newApplication(internship, id, now);
  return { apps: { ...apps, [internship.id]: record }, record, created: true };
}

export interface ApplicationPatch {
  status?: ApplicationStatus;
  notes?: string;
}

export function patchApplication(r: ApplicationRecord, patch: ApplicationPatch, now: Date = new Date()): ApplicationRecord {
  return {
    ...r,
    ...(patch.status && isApplicationStatus(patch.status) ? { status: patch.status } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes.slice(0, MAX_NOTES) } : {}),
    updatedAt: now.toISOString(),
  };
}

/**
 * Normalise stored records (older demo data used {internshipId, status, updatedAt}
 * and an "interested" status). "interested" was never an application: it is
 * turned into a bookmark instead of being dropped.
 */
export function migrateApplications(raw: Record<string, unknown> | null | undefined, saved: string[]): { apps: Record<string, ApplicationRecord>; saved: string[]; changed: boolean } {
  const apps: Record<string, ApplicationRecord> = {};
  const bookmarks = [...saved];
  let changed = false;
  for (const [key, value] of Object.entries(raw ?? {})) {
    const r = value as Omit<Partial<ApplicationRecord>, "status"> & { status?: string };
    const internshipId = r.internshipId ?? key;
    if (r.status === "interested") {
      if (!bookmarks.includes(internshipId)) bookmarks.push(internshipId);
      changed = true;
      continue;
    }
    if (!isApplicationStatus(r.status)) {
      changed = true;
      continue;
    }
    const ts = r.updatedAt ?? new Date(0).toISOString();
    const full: ApplicationRecord = {
      id: r.id ?? `app-${internshipId}`,
      internshipId,
      status: r.status,
      appliedAt: r.appliedAt ?? r.createdAt ?? ts,
      notes: typeof r.notes === "string" ? r.notes : "",
      snapshot: r.snapshot ?? null,
      createdAt: r.createdAt ?? ts,
      updatedAt: ts,
    };
    if (!r.id || !r.appliedAt || r.notes === undefined || r.snapshot === undefined || !r.createdAt) changed = true;
    apps[internshipId] = full;
  }
  return { apps, saved: bookmarks, changed };
}

/** Newest first by application date. */
export function sortApplications(apps: Record<string, ApplicationRecord>): ApplicationRecord[] {
  return Object.values(apps).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt) || a.internshipId.localeCompare(b.internshipId));
}

/** Live listing details if loaded, otherwise the snapshot taken at application time. */
export function applicationDetails(r: ApplicationRecord, live: Internship | undefined): InternshipSnapshot & { available: boolean } {
  if (live) return { ...snapshotOf(live), available: true };
  return { ...(r.snapshot ?? { companyName: "—", position: "—", deadline: null, applicationUrl: null, sourceUrl: null }), available: false };
}
