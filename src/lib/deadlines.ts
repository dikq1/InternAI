/**
 * Deadline arithmetic in Kazakhstan time (Asia/Almaty).
 *
 * Deadlines are stored as calendar dates (YYYY-MM-DD) without a closing time,
 * so the whole deadline day is still open: a listing expires only once the
 * date in Almaty is strictly after the deadline. Listings without a deadline
 * are never treated as expired, and missing deadlines are never invented.
 *
 * The time zone is resolved through Intl (tzdata), not a fixed offset, so
 * offset changes are picked up automatically.
 */

export const KZ_TIME_ZONE = "Asia/Almaty";

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: KZ_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Today's calendar date in Almaty as YYYY-MM-DD. */
export function todayInKz(now: Date = new Date()): string {
  return fmt.format(now);
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/** Parse the date part of a deadline; null for malformed input. */
export function deadlineDate(deadline: string | null | undefined): string | null {
  const m = deadline ? DATE_RE.exec(deadline) : null;
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/**
 * Whole days from today (Almaty) to the deadline date.
 * 0 = the deadline is today, negative = already passed, null = no deadline.
 */
export function daysUntilDeadline(deadline: string | null | undefined, now: Date = new Date()): number | null {
  const d = deadlineDate(deadline);
  if (!d) return null;
  return dayNumber(d) - dayNumber(todayInKz(now));
}

export function isDeadlinePassed(deadline: string | null | undefined, now: Date = new Date()): boolean {
  const days = daysUntilDeadline(deadline, now);
  return days !== null && days < 0;
}

export type Urgency = "high" | "medium" | "low" | "passed" | "unknown";

/** 0–2 days: high (red), 3–7: medium (amber), 8+: low (neutral). */
export function deadlineUrgency(deadline: string | null | undefined, now: Date = new Date()): Urgency {
  const days = daysUntilDeadline(deadline, now);
  if (days === null) return "unknown";
  if (days < 0) return "passed";
  if (days <= 2) return "high";
  if (days <= 7) return "medium";
  return "low";
}

/**
 * Comparator: nearest upcoming deadline first; listings without a deadline
 * (and, defensively, passed ones) go last. Ties are left to `tie`.
 */
export function compareByDeadline<T extends { deadline: string | null }>(a: T, b: T, now: Date = new Date(), tie: (a: T, b: T) => number = () => 0): number {
  const da = daysUntilDeadline(a.deadline, now);
  const db = daysUntilDeadline(b.deadline, now);
  const ka = da === null || da < 0 ? Number.POSITIVE_INFINITY : da;
  const kb = db === null || db < 0 ? Number.POSITIVE_INFINITY : db;
  if (ka !== kb) return ka - kb;
  return tie(a, b);
}
