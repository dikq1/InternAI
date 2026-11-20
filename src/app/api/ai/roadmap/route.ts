import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { aiRoadmapWeeks } from "@/lib/ai/services";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { resourcesFor } from "@/lib/roadmap/resources";
import { roadmapRequestSchema } from "@/lib/schemas";

/**
 * POST /api/ai/roadmap — Gemini-generated weekly plan.
 * Returns { weeks: null } when AI is unavailable; the client then uses the
 * deterministic generator. Only verified resources are attached.
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "roadmap", 10);
  if (rl) return rl;

  const body = await readJsonInput(req);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = roadmapRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const idPrefix = `rm${Date.now().toString(36)}`;
  const weeks = await aiRoadmapWeeks({ ...parsed.data, idPrefix }, aiDeps());
  if (!weeks) return NextResponse.json({ weeks: null, engine: "deterministic" });
  for (const w of weeks) w.resources = w.skills.flatMap(resourcesFor);
  return NextResponse.json({ weeks, engine: "gemini" });
}
