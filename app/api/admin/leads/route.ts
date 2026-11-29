import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { fetchAllRows } from "@/lib/fetch-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("pipeline_status");

  const sb = getServiceClient();
  const { data, error } = await fetchAllRows<Record<string, unknown>>(() => {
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
      .order("id", { ascending: false });
    if (status) q = q.eq("pipeline_status", status);
    return q;
  });

  if (error) {
    return apiErrorResponse(error);
  }
  return NextResponse.json({ leads: data });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}
