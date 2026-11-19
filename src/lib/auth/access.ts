/**
 * Pure authorization decisions (unit-tested). Route handlers gather the
 * inputs server-side (verified session + DB role + cookies) and call these.
 * Nothing here trusts client-provided role claims.
 */

export interface AccessInput {
  /** Verified server-side via supabase.auth.getUser() + profiles.role. */
  user: { id: string; role: "student" | "admin" } | null;
  /** The demo cookie is present. */
  demoCookie: boolean;
  /** Demo mode allowed by deployment config (DEMO_MODE !== "disabled"). */
  demoEnabled: boolean;
}

export type AccessDecision = { allowed: true; as: "admin" | "demo" | "student" } | { allowed: false; status: 401 | 403; reason: string };

/** AI extraction / admin tools: real admins, or the local demo sandbox. */
export function canUseAdminTools(i: AccessInput): AccessDecision {
  if (i.user?.role === "admin") return { allowed: true, as: "admin" };
  if (i.user) return { allowed: false, status: 403, reason: "admin_only" };
  if (i.demoCookie && i.demoEnabled) return { allowed: true, as: "demo" };
  return { allowed: false, status: 401, reason: "unauthenticated" };
}

/** Writes to the shared database (publish, archive, delete): real admins only — never demo. */
export function canWriteSharedInternships(i: AccessInput): AccessDecision {
  if (!i.user) return { allowed: false, status: 401, reason: "unauthenticated" };
  if (i.user.role !== "admin") return { allowed: false, status: 403, reason: "admin_only" };
  return { allowed: true, as: "admin" };
}

/** Student AI features (resume analysis, explanations, roadmap). */
export function canUseStudentAi(i: AccessInput): AccessDecision {
  if (i.user) return { allowed: true, as: i.user.role === "admin" ? "admin" : "student" };
  if (i.demoCookie && i.demoEnabled) return { allowed: true, as: "demo" };
  return { allowed: false, status: 401, reason: "unauthenticated" };
}
