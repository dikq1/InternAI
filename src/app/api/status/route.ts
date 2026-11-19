import { connection, NextResponse } from "next/server";
import { GEMINI_MODEL, isGeminiConfigured } from "@/lib/ai/gemini";
import { demoEnabled } from "@/lib/api/guard";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Which optional integrations are configured (no secrets are exposed). */
export async function GET() {
  await connection();
  return NextResponse.json({
    gemini: isGeminiConfigured(),
    model: isGeminiConfigured() ? GEMINI_MODEL : null,
    supabase: isSupabaseConfigured(),
    demo: demoEnabled(),
  });
}
