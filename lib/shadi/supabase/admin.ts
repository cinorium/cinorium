import { createClient } from "@supabase/supabase-js";
import { getSupabaseUrl } from "./env";

/**
 * Server-only privileged Supabase client (bypasses RLS).
 *
 * SECURITY:
 * - Never import this file into any Client Component.
 * - Call only after verifying admin authorization or inside validated server-side
 *   endpoints (e.g. generating inquiry records without exposing table reads).
 */
export function createShadiAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createShadiAdminClient() cannot be called in a browser environment.");
  }

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!serviceKey) {
    throw new Error(
      "Missing server-side Supabase privileged key. Set SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)."
    );
  }

  return createClient(getSupabaseUrl(), serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
