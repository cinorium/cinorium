import { NextRequest, NextResponse } from "next/server";
import { getShadiAdminUser } from "@/lib/shadi/auth";
import { createShadiServerClient } from "@/lib/shadi/supabase/server";
import { mapInquiryRow } from "@/lib/shadi/mappers";
import { buildInquiriesCsv } from "@/lib/shadi/csv";

export async function GET(req: NextRequest) {
  const admin = await getShadiAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const pkg = searchParams.get("package");
    const q = searchParams.get("q")?.trim().toLowerCase() || "";
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const supabase = await createShadiServerClient();
    const { data, error } = await supabase
      .from("shadi_inquiries")
      .select("*")
      .order("inquiry_date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let inquiries = (data || []).map(mapInquiryRow);

    if (status && status !== "all") {
      inquiries = inquiries.filter((i) => i.inquiryStatus === status);
    }
    if (pkg && pkg !== "all") {
      inquiries = inquiries.filter((i) => i.packageTier === pkg);
    }
    if (q) {
      inquiries = inquiries.filter(
        (i) =>
          i.customerName.toLowerCase().includes(q) ||
          i.whatsappNumber.toLowerCase().includes(q) ||
          i.inquiryCode.toLowerCase().includes(q)
      );
    }
    if (from) {
      inquiries = inquiries.filter((i) => i.inquiryDate.slice(0, 10) >= from);
    }
    if (to) {
      inquiries = inquiries.filter((i) => i.inquiryDate.slice(0, 10) <= to);
    }

    const csv = buildInquiriesCsv(inquiries);
    const today = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="shadi-inquiries-${today}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to export inquiries." }, { status: 500 });
  }
}
