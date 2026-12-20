import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

/**
 * Server-side Supabase client for Server Components, Server Actions, and Route Handlers.
 * Bound to the current request's cookie store so Supabase Auth sessions and RLS execute
 * under the authenticated user (or anon when signed out).
 */
export async function createShadiServerClient() {
  const cookieStore = await cookies();

  return createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where mutating cookies is not allowed.
          // Session refresh is handled by root proxy.ts.
        }
      },
    },
  });
}
