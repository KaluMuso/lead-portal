import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("pipeline_status");

  const sb = getServiceClient();
  let q = sb
    .from("company_cold_leads")
    .select(
      [
        "id",
        "access_token",
        "lead_key",
        "company_name",
        "trading_name",
        "summary",
        "sector",
        "primary_city",
        "primary_province",
        "contact_email",
        "digital_score",
        "pipeline_status",
        "email_verification_status",
        "priority",
        "last_enriched_at",
      ].join(", ")
    )
    .order("id", { ascending: false })
    .limit(4000);

  if (status) {
    q = q.eq("pipeline_status", status);
  }

  const { data, error } = await q;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ leads: data || [] });
}
