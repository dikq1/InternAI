import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { shortAnswerFeedback } from "@/lib/learning/ai";
import { criteriaMet } from "@/lib/learning/quiz";
import { feedbackRequestSchema } from "@/lib/learning/schemas";

/**
 * POST /api/ai/feedback — formative AI feedback on an open quiz answer.
 * The rubric check is deterministic and always returned; AI text is optional.
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "feedback", 30);
  if (rl) return rl;
  const body = await readJsonInput(req);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = feedbackRequestSchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const { question, answer, locale } = parsed.data;
  const met = criteriaMet(answer, question.criteria);
  const ai = await shortAnswerFeedback(question, answer, met, locale, aiDeps());
  return NextResponse.json({ met, feedback: ai?.text ?? null, engine: ai?.engine ?? "demo" });
}
