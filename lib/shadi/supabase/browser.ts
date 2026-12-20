"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

/**
 * Browser-safe Supabase client for Client Components (e.g. /shadi-admin/login).
 * Uses only the public URL and publishable/anon key. Never uses service-role credentials.
 */
export function createShadiBrowserClient() {
  return createBrowserClient(getSupabaseUrl(), getSupabasePublishableKey());
}
