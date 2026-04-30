import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, email1_subject, email1_body, whatsapp_body, last_enriched_at, created_at, sent_at"
    )
    .eq("id", numericId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lead: data });
}
