import { NextResponse } from "next/server";
import { z } from "zod";
import { accessInput, badRequest, deny } from "@/lib/api/guard";
import { canWriteSharedInternships } from "@/lib/auth/access";
import { findDuplicate } from "@/lib/extraction/dedupe";
import { contentHash, normalizeSourceUrl } from "@/lib/extraction/text-utils";
import { extractedInternshipSchema, internshipInputSchema } from "@/lib/schemas";
import { internshipInputToRow, rowToInternship } from "@/lib/supabase/mappers";

/** GET /api/admin/internships — all listings incl. drafts (admins only). */
export async function GET() {
  const input = await accessInput();
  const access = canWriteSharedInternships(input);
  if (!access.allowed) return deny(access);
  const { data, error } = await input.supabase!.from("internships").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });
  return NextResponse.json({ internships: (data ?? []).map(rowToInternship) });
}

const createSchema = z.object({
  internship: internshipInputSchema,
  status: z.enum(["draft", "active", "unverified"]),
  import: z
    .object({
      rawText: z.string().min(20).max(8000),
      engine: z.enum(["gemini", "heuristic"]),
      extracted: extractedInternshipSchema,
    })
    .optional(),
  force: z.boolean().optional(),
});

/** POST /api/admin/internships — create a draft or publish (admins only). */
export async function POST(req: Request) {
  const input = await accessInput();
  const access = canWriteSharedInternships(input);
  if (!access.allowed) return deny(access);
  const supabase = input.supabase!;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest(parsed.error.issues);
  const { internship, status, import: imp, force } = parsed.data;

  const rawText = imp?.rawText ?? null;
  const hash = rawText ? contentHash(rawText) : null;

  if (rawText && !force) {
    const fields = "id, raw_text, source_url, content_hash";
    // Exact checks cover all history; similar-content checks cover the latest
    // 500 listings even when the announcement's URL and hash differ.
    const source = normalizeSourceUrl(internship.sourceUrl);
    const queries = [
      supabase.from("internships").select(fields).eq("content_hash", hash).limit(1),
      supabase.from("internships").select(fields).order("created_at", { ascending: false }).limit(500),
    ];
    if (source) queries.push(supabase.from("internships").select(fields).eq("source_url_normalized", source).limit(1));
    const results = await Promise.all(queries);
    if (results.some((r) => r.error)) return NextResponse.json({ error: "db_error" }, { status: 500 });
    const existing = results.flatMap((r) => r.data ?? []);
    const dup = findDuplicate(
      { text: rawText, sourceUrl: internship.sourceUrl },
      (existing ?? []).map((e) => ({ id: e.id, rawText: e.raw_text, sourceUrl: e.source_url, contentHash: e.content_hash })),
    );
    if (dup) return NextResponse.json({ error: "duplicate", duplicate: dup }, { status: 409 });
  }

  const row = {
    ...internshipInputToRow(internship),
    status,
    source_type: imp ? "telegram" : "manual",
    source_name: imp ? "Telegram" : null,
    source_url_normalized: normalizeSourceUrl(internship.sourceUrl),
    raw_text: rawText,
    content_hash: hash,
    is_synthetic: false,
    created_by: input.user!.id,
  };
  const { data, error } = await supabase.from("internships").insert(row).select("*").single();
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "duplicate" }, { status: 409 });
    return NextResponse.json({ error: "db_error" }, { status: 500 });
  }

  if (imp) {
    await supabase.from("internship_sources").insert({
      internship_id: data.id,
      source_type: "telegram",
      source_url: internship.sourceUrl,
      raw_text: imp.rawText,
      published_at: internship.publishedAt,
    });
    await supabase.from("internship_imports").insert({
      created_by: input.user!.id,
      raw_text: imp.rawText,
      source_url: internship.sourceUrl,
      content_hash: hash,
      engine: imp.engine,
      extracted: imp.extracted,
      confidence: imp.extracted.confidence,
      status: status === "draft" ? "draft" : "published",
      internship_id: data.id,
    });
  }
  return NextResponse.json({ internship: rowToInternship(data) }, { status: 201 });
}
