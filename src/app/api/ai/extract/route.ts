import { NextResponse } from "next/server";
import { extractInternship } from "@/lib/ai/services";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseAdminTools } from "@/lib/auth/access";
import { importRequestSchema } from "@/lib/schemas";

/**
 * POST /api/ai/extract — Telegram announcement → structured internship.
 * Admin-only (or local demo sandbox). Does not persist anything:
 * the admin must review and explicitly publish.
 */
export async function POST(req: Request) {
  const access = canUseAdminTools(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "extract", 15);
  if (rl) return rl;

  const parsed = importRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));

  const { text, sourceUrl, publishedAt } = parsed.data;
  const result = await extractInternship(text, { sourceUrl: sourceUrl || null, publishedAt: publishedAt || null }, aiDeps());
  return NextResponse.json(result);
}
