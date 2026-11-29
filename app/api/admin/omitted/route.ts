import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, company_name, trading_name, sector, primary_city, notes, contact_email, pipeline_status, updated_at, email_verification_status"
    )
    .eq("pipeline_status", "skipped")
    .order("updated_at", { ascending: false })
    .limit(500);

  if (error) return apiErrorResponse(error);
  return NextResponse.json({ leads: data ?? [] });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}
