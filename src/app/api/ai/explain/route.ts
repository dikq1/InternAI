import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { explainMatch } from "@/lib/ai/services";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { explainRequestSchema } from "@/lib/schemas";
import type { MatchResult, ReasonCode } from "@/lib/types";

/**
 * POST /api/ai/explain — natural-language explanation of an already
 * computed match. Only scores/skills are sent (no personal data).
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "explain", 30);
  if (rl) return rl;

  const body = await readJsonInput(req);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = explainRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const b = parsed.data;
  const match: MatchResult = {
    internshipId: "",
    score: b.score,
    components: { skills: 0, semantic: null, category: 0, location: 0, format: 0 },
    weights: { skills: 0, semantic: 0, category: 0, location: 0, format: 0 },
    matchedSkills: b.matchedSkills,
    matchedPreferred: [],
    partialMatches: [],
    missingRequired: b.missingRequired,
    missingPreferred: b.missingPreferred,
    requiredCoverage: { matched: b.matchedSkills.length, total: b.matchedSkills.length + b.missingRequired.length },
    eligibility: { status: b.eligibility, issues: [] },
    reasons: b.reasons as ReasonCode[],
  };
  return NextResponse.json(await explainMatch({ locale: b.locale, position: b.position, companyName: b.companyName, match }, aiDeps()));
}
