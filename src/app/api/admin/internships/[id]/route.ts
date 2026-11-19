import { NextResponse } from "next/server";
import { z } from "zod";
import { accessInput, badRequest, deny } from "@/lib/api/guard";
import { canWriteSharedInternships } from "@/lib/auth/access";
import { normalizeSourceUrl } from "@/lib/extraction/text-utils";
import { internshipInputSchema, internshipStatusSchema } from "@/lib/schemas";
import { internshipInputToRow, rowToInternship } from "@/lib/supabase/mappers";

const patchSchema = z.object({
  patch: internshipInputSchema.partial().optional(),
  status: internshipStatusSchema.exclude(["demo"]).optional(),
});

/** PATCH /api/admin/internships/:id — edit fields / change status (admins only). */
export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/internships/[id]">) {
  const input = await accessInput();
  const access = canWriteSharedInternships(input);
  if (!access.allowed) return deny(access);
  const { id } = await ctx.params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues);
  const row: Record<string, unknown> = { ...internshipInputToRow(parsed.data.patch ?? {}), ...(parsed.data.status ? { status: parsed.data.status } : {}) };
  if (parsed.data.patch?.sourceUrl !== undefined) row.source_url_normalized = normalizeSourceUrl(parsed.data.patch.sourceUrl);

  const { data, error } = await input.supabase!.from("internships").update(row).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });
  return NextResponse.json({ internship: rowToInternship(data) });
}

/** DELETE /api/admin/internships/:id — remove (e.g. duplicates). Admins only. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/internships/[id]">) {
  const input = await accessInput();
  const access = canWriteSharedInternships(input);
  if (!access.allowed) return deny(access);
  const { id } = await ctx.params;
  const { error } = await input.supabase!.from("internships").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
