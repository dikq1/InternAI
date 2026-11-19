import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { generateJson, generateText, isGeminiConfigured, sanitizeUntrusted } from "../ai/gemini";
import type { AiDeps } from "../ai/services";
import type { AccessDecision, AccessInput } from "../auth/access";
import { clientKey, rateLimit } from "../rate-limit";
import { DEMO_COOKIE } from "../supabase/config";
import { getSessionUser } from "../supabase/server";

export function demoEnabled(): boolean {
  return process.env.DEMO_MODE !== "disabled";
}

/** Collect verified access inputs for the current request. */
export async function accessInput(): Promise<AccessInput & { supabase: Awaited<ReturnType<typeof getSessionUser>>["supabase"] }> {
  const store = await cookies();
  const { user, supabase } = await getSessionUser();
  return { user, supabase, demoCookie: store.get(DEMO_COOKIE)?.value === "1", demoEnabled: demoEnabled() };
}

export function deny(d: Extract<AccessDecision, { allowed: false }>) {
  return NextResponse.json({ error: d.reason }, { status: d.status });
}

export function limited(req: Request, bucket: string, limit = 20): NextResponse | null {
  if (rateLimit(`${bucket}:${clientKey(req)}`, limit)) return null;
  return NextResponse.json({ error: "rate_limited" }, { status: 429 });
}

export function aiDeps(): AiDeps {
  return { generateJson, generateText, sanitize: sanitizeUntrusted, enabled: isGeminiConfigured() };
}

export function badRequest(details: unknown) {
  return NextResponse.json({ error: "invalid_input", details }, { status: 400 });
}
