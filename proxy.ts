import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const LOGIN_PATH = "/shadi-admin/login";
const LOGOUT_API_PATH = "/api/shadi-admin/auth/logout";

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
 * Next.js 16 Proxy convention (replaces deprecated middleware.ts).
 * Scoped strictly to /shadi-admin/* and /api/shadi-admin/* so existing
 * Cinorium marketing pages and /admin/signals are completely unaffected.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname.startsWith("/api/shadi-admin");
  const isLoginPage = pathname === LOGIN_PATH;
  const isLogoutRoute = pathname === LOGOUT_API_PATH;

  // Always allow logout endpoint to clear session cookies.
  if (isLogoutRoute) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  // Fail-closed if Supabase public credentials are missing.
  if (!supabaseUrl || !supabaseKey) {
    if (isApiRoute) {
      return NextResponse.json(
        { error: "Authentication service is not configured." },
        { status: 503 }
      );
    }
    if (!isLoginPage) {
      return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const hasAdminRole = user?.app_metadata?.role === "admin";
  const allowlist = getAllowedAdminEmails();
  const isEmailAllowed =
    allowlist.size === 0 ||
    Boolean(user?.email && allowlist.has(user.email.trim().toLowerCase()));
  const isAuthorizedAdmin = Boolean(user && hasAdminRole && isEmailAllowed);

  if (isApiRoute && !isAuthorizedAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isLoginPage && !isAuthorizedAdmin) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && isAuthorizedAdmin) {
    return NextResponse.redirect(new URL("/shadi-admin", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/shadi-admin/:path*", "/api/shadi-admin/:path*"],
};
