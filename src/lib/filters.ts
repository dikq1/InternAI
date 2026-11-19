/**
 * Internship search, filtering, sorting and pagination (pure functions).
 */
import { canonicalCity } from "./reference";
import { canonicalSkill } from "./skills/taxonomy";
import type { Internship, InternshipStatus, MatchResult, PaidStatus, WorkFormat } from "./types";

export interface InternshipFilters {
  q: string;
  city: string; // "" = any, "remote" handled by format
  format: WorkFormat | "";
  paid: PaidStatus | "";
  category: string;
  beginnerOnly: boolean;
  showExpired: boolean;
  sort: "match" | "newest" | "deadline";
}

export const DEFAULT_FILTERS: InternshipFilters = {
  q: "",
  city: "",
  format: "",
  paid: "",
  category: "",
  beginnerOnly: false,
  showExpired: false,
  sort: "match",
};

export const PUBLIC_STATUSES: InternshipStatus[] = ["active", "unverified", "demo", "expired"];

/** Status as displayed to students: listings past their deadline are expired. */
export function effectiveStatus(i: Internship, now: Date = new Date()): InternshipStatus {
  if (i.status === "draft" || i.status === "archived") return i.status;
  if (i.deadline) {
    const end = new Date(`${i.deadline}T23:59:59`);
    if (end < now) return "expired";
  }
  return i.status;
}

export function isPubliclyVisible(i: Internship): boolean {
  return PUBLIC_STATUSES.includes(i.status);
}

function haystack(i: Internship): string {
  return [i.position, i.companyName, i.description, i.category ?? "", ...i.requiredSkills, ...i.preferredSkills].join(" \n ").toLowerCase();
}

export function matchesQuery(i: Internship, q: string): boolean {
  const tokens = q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!tokens.length) return true;
  const hay = haystack(i);
  const skills = [...i.requiredSkills, ...i.preferredSkills].map((s) => s.toLowerCase());
  return tokens.every((t) => hay.includes(t) || skills.includes(canonicalSkill(t).toLowerCase()));
}

export function filterInternships(
  list: readonly Internship[],
  f: InternshipFilters,
  matches: Record<string, MatchResult> = {},
  now: Date = new Date(),
): Internship[] {
  const cityCanon = f.city ? canonicalCity(f.city)?.toLowerCase() : "";
  const out = list.filter((i) => {
    if (!isPubliclyVisible(i)) return false;
    const status = effectiveStatus(i, now);
    if (!f.showExpired && status === "expired") return false;
    if (!matchesQuery(i, f.q)) return false;
    if (cityCanon && canonicalCity(i.city)?.toLowerCase() !== cityCanon) return false;
    if (f.format && i.workFormat !== f.format) return false;
    if (f.paid && i.paidStatus !== f.paid) return false;
    if (f.category && i.category !== f.category) return false;
    if (f.beginnerOnly && !i.beginnerFriendly) return false;
    return true;
  });

  const byNewest = (a: Internship, b: Internship) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt) || a.id.localeCompare(b.id);
  if (f.sort === "newest") return out.sort(byNewest);
  if (f.sort === "deadline")
    return out.sort((a, b) => {
      if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline) || a.id.localeCompare(b.id);
      if (a.deadline) return -1;
      if (b.deadline) return 1;
      return byNewest(a, b);
    });
  // "match": by compatibility when a profile exists, otherwise newest
  if (Object.keys(matches).length === 0) return out.sort(byNewest);
  const rank = { eligible: 0, unknown: 1, ineligible: 2 } as const;
  return out.sort((a, b) => {
    const ma = matches[a.id];
    const mb = matches[b.id];
    if (!ma || !mb) return ma ? -1 : mb ? 1 : byNewest(a, b);
    return rank[ma.eligibility.status] - rank[mb.eligibility.status] || mb.score - ma.score || a.id.localeCompare(b.id);
  });
}

export function paginate<T>(list: readonly T[], page: number, perPage: number): { items: T[]; page: number; pages: number; total: number } {
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const p = Math.min(Math.max(1, page), pages);
  return { items: list.slice((p - 1) * perPage, p * perPage), page: p, pages, total: list.length };
}
