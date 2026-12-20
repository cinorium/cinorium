import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createShadiServerClient } from "./supabase/server";
import { isSupabasePublicConfigured } from "./supabase/env";

/**
 * Returns normalized lowercase emails from SHADI_ADMIN_EMAILS (comma-separated).
 * Used as an optional defense-in-depth owner allowlist alongside app_metadata.role.
 */
function getAllowedAdminEmails(): Set<string> {
  const raw = process.env.SHADI_ADMIN_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
}

/**
 * Checks whether an authenticated Supabase Auth user is authorized as a Shadi owner/admin.
 * Fail-closed:
 * - Requires app_metadata.role === 'admin' (matches SQL RLS public.is_shadi_admin()).
 * - If SHADI_ADMIN_EMAILS is configured, the user's email must also appear in that allowlist.
 */
export function isShadiAdminUser(user: User | null): boolean {
  if (!user) return false;

  const hasAdminRole = user.app_metadata?.role === "admin";
  if (!hasAdminRole) return false;

  const allowlist = getAllowedAdminEmails();
  if (allowlist.size > 0) {
    const email = user.email?.trim().toLowerCase();
    return Boolean(email && allowlist.has(email));
  }

  return true;
}

/**
 * Reads and cryptographically verifies the current user via Supabase Auth getUser().
 * Never relies on getSession() for authorization decisions.
 * Fail-closed: returns null if unconfigured, unauthenticated, or unauthorized.
 */
export async function getShadiAdminUser(): Promise<User | null> {
  if (!isSupabasePublicConfigured()) {
    return null;
  }

  try {
    const supabase = await createShadiServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;
    if (!isShadiAdminUser(user)) return null;

    return user;
  } catch {
    return null;
  }
}

/**
 * Server Component guard for /shadi-admin pages.
 * Redirects unauthenticated or unauthorized visitors to /shadi-admin/login.
 */
export async function requireShadiAdmin(): Promise<User> {
  const user = await getShadiAdminUser();
  if (!user) {
    redirect("/shadi-admin/login");
  }
  return user;
}
