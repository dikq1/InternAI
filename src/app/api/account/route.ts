import { NextResponse } from "next/server";
import { accessInput } from "@/lib/api/guard";
import { RESUME_BUCKET } from "@/lib/supabase/config";
import { getServiceSupabase } from "@/lib/supabase/server";

/**
 * DELETE /api/account — delete the signed-in user's data.
 * Resume files are removed from private storage; the profile row cascades
 * to saved internships, applications, analyses and roadmaps. Deleting the
 * auth user itself requires SUPABASE_SERVICE_ROLE_KEY (server-only).
 */
export async function DELETE() {
  const { user, supabase } = await accessInput();
  if (!user || !supabase) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const { data: files } = await supabase.storage.from(RESUME_BUCKET).list(user.id);
  if (files?.length) await supabase.storage.from(RESUME_BUCKET).remove(files.map((f) => `${user.id}/${f.name}`));
  const { error } = await supabase.from("profiles").delete().eq("id", user.id);
  if (error) return NextResponse.json({ error: "db_error" }, { status: 500 });

  const admin = getServiceSupabase();
  let authDeleted = false;
  if (admin) authDeleted = !(await admin.auth.admin.deleteUser(user.id)).error;
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true, authDeleted });
}
