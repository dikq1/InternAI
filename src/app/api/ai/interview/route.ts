import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { evaluateInterviewAnswer, interviewPlanAi } from "@/lib/learning/ai";
import { interviewRequestSchema } from "@/lib/learning/schemas";

/**
 * POST /api/ai/interview
 *  - action "plan": Gemini question plan, or { questions: null } → client uses the scripted plan.
 *  - action "evaluate": Gemini evaluation grounded in the question's concepts,
 *    or the scripted rubric evaluation (engine: "demo").
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "interview", 30);
  if (rl) return rl;
  const body = await readJsonInput(req);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = interviewRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const b = parsed.data;
  if (b.action === "plan") {
    const questions = await interviewPlanAi(b, aiDeps());
    return NextResponse.json({ questions, engine: questions ? "gemini" : "demo" });
  }
  return NextResponse.json(await evaluateInterviewAnswer(b.question, b.answer, b.locale, aiDeps()));
}
