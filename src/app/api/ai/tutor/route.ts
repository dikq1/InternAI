import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { tutorReply } from "@/lib/learning/ai";
import { tutorRequestSchema } from "@/lib/learning/schemas";
import type { Lesson } from "@/lib/learning/types";

/**
 * POST /api/ai/tutor — lesson-grounded tutor reply.
 * Always answers: Gemini when available, otherwise a scripted reply built
 * from the lesson text (engine: "demo").
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "tutor", 30);
  if (rl) return rl;
  const body = await readJsonInput(req, 128 * 1024);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = tutorRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const b = parsed.data;
  return NextResponse.json(await tutorReply({ ...b, lesson: b.lesson as Lesson }, aiDeps()));
}
