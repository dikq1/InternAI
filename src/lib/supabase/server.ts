import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/** Per-request server client bound to the user's session cookies. */
export async function getServerSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // called from a context where cookies are read-only; proxy refreshes the session
        }
      },
    },
  });
}

/**
 * Service-role client. NEVER import from client code. Only used for
 * operations that RLS intentionally does not allow (e.g. deleting an auth user).
 */
export function getServiceSupabase(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured() || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface SessionUser {
  id: string;
  email: string | null;
  role: "student" | "admin";
}

/** Verify the session server-side and load the role from the database. */
export async function getSessionUser(): Promise<{ user: SessionUser | null; supabase: SupabaseClient | null }> {
  const supabase = await getServerSupabase();
  if (!supabase) return { user: null, supabase: null };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { user: null, supabase };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return { user: { id: data.user.id, email: data.user.email ?? null, role: profile?.role === "admin" ? "admin" : "student" }, supabase };
}
