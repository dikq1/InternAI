import { NextResponse } from "next/server";
import { analyzeResume } from "@/lib/ai/services";
import { accessInput, aiDeps, badRequest, deny, limited } from "@/lib/api/guard";
import { canUseStudentAi } from "@/lib/auth/access";

const MAX_BYTES = 5 * 1024 * 1024;

async function pdfToText(buf: ArrayBuffer): Promise<string> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return (Array.isArray(text) ? text.join("\n") : text).replace(/[ \t]+\n/g, "\n");
}

/**
 * POST /api/resume/analyze (multipart): file (PDF) or text, consent=true.
 * The file is processed in memory and not stored by this endpoint; raw
 * resume text is never logged. Storage (Supabase mode) is a separate,
 * user-initiated upload to a private bucket.
 */
export async function POST(req: Request) {
  const access = canUseStudentAi(await accessInput());
  if (!access.allowed) return deny(access);
  const rl = limited(req, "resume", 10);
  if (rl) return rl;

  const form = await req.formData().catch(() => null);
  if (!form) return badRequest("multipart_required");
  if (form.get("consent") !== "true") return NextResponse.json({ error: "consent_required" }, { status: 400 });
  const locale = (["ru", "kk", "en"] as const).find((l) => l === form.get("locale")) ?? "ru";
  const useAi = form.get("useAi") === "true";

  let text = "";
  let fileName: string | null = null;
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "file_too_large" }, { status: 413 });
    const buf = await file.arrayBuffer();
    const magic = new TextDecoder().decode(new Uint8Array(buf.slice(0, 5)));
    if (magic !== "%PDF-") return NextResponse.json({ error: "not_a_pdf" }, { status: 415 });
    try {
      text = await pdfToText(buf);
    } catch {
      return NextResponse.json({ error: "pdf_unreadable" }, { status: 422 });
    }
    fileName = file.name.slice(0, 120);
  } else {
    const t = form.get("text");
    text = typeof t === "string" ? t : "";
  }
  text = text.slice(0, 30_000);
  if (text.trim().length < 50) return NextResponse.json({ error: "text_too_short" }, { status: 422 });

  const analysis = await analyzeResume(text, { locale, id: `ra-${Date.now().toString(36)}`, fileName, useAi }, aiDeps());
  return NextResponse.json({ analysis, characters: text.length });
}
