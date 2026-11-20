import { NextResponse } from "next/server";
import { readJsonInput } from "@/lib/api/body";
import { z } from "zod";
import { cosine, embed, isGeminiConfigured } from "@/lib/ai/gemini";
import { accessInput, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";
import { hashString } from "@/lib/extraction/text-utils";

const bodySchema = z.object({
  /** Non-identifying profile summary: major, interests, skills. */
  profileText: z.string().min(3).max(2000),
  internships: z.array(z.object({ id: z.string().max(80), text: z.string().max(4000) })).max(80),
});

// embeddings of public internship texts are cached per server instance
const cache = new Map<string, number[]>();

/**
 * POST /api/ai/semantic — optional semantic similarity via embeddings.
 * Returns { scores: null } when embeddings are unavailable; the matching
 * engine then re-normalises its weights.
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "semantic", 10);
  if (rl) return rl;
  if (!isGeminiConfigured()) return NextResponse.json({ scores: null });

  const body = await readJsonInput(req, 1024 * 1024);
  if (body.tooLarge) return NextResponse.json({ error: "input_too_large" }, { status: 413 });
  const parsed = bodySchema.safeParse(body.data);
  if (!parsed.success) return badRequest(parsed.error.issues);
  const { profileText, internships } = parsed.data;

  const missing = internships.filter((i) => !cache.has(hashString(i.text)));
  const texts = [profileText, ...missing.map((i) => i.text)];
  const vecs = await embed(texts);
  if (!vecs) return NextResponse.json({ scores: null });
  missing.forEach((i, idx) => cache.set(hashString(i.text), vecs[idx + 1]));
  const profileVec = vecs[0];

  const scores: Record<string, number> = {};
  for (const i of internships) {
    const v = cache.get(hashString(i.text));
    // map typical cosine range [0.5, 0.9] onto [0, 1]
    if (v) scores[i.id] = Math.round(Math.min(1, Math.max(0, (cosine(profileVec, v) - 0.5) / 0.4)) * 100) / 100;
  }
  while (cache.size > 512) cache.delete(cache.keys().next().value!);
  return NextResponse.json({ scores });
}
