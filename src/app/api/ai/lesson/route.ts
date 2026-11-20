import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { generateLessonAi } from "@/lib/learning/ai";
import { lessonRequestSchema } from "@/lib/learning/schemas";

/**
 * POST /api/ai/lesson — Gemini-generated lesson with a validated 5-question quiz.
 * Returns { lesson: null } when AI is unavailable or the output fails validation;
 * the client then shows curated demo content or an outline lesson.
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "lesson", 8);
  if (rl) return rl;
  const body = await readJsonInput(req);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = lessonRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const lesson = await generateLessonAi(parsed.data, aiDeps());
  return NextResponse.json({ lesson, engine: lesson ? "gemini" : "demo" });
}
