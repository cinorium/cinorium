import { NextResponse } from "next/server";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { isSupabasePublicConfigured } from "@/lib/shadi/supabase/env";

export async function POST() {
  if (!isSupabasePublicConfigured()) {
    return NextResponse.json({ success: true });
  }

  try {
    const supabase = await createShadiServerClient();
    await supabase.auth.signOut();
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to sign out." },
      { status: 500 }
    );
  }
}
