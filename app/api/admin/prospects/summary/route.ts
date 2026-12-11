import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { addDays, lusakaToday } from "@/lib/prospects/status";
import { buildSummary } from "@/lib/prospects/summary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?campaign=<id> -> Monday summary for the 7 days up to today (Lusaka). Read-only; sends nothing. */
export async function GET(req: NextRequest) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const today = lusakaToday();
    const since = addDays(today, -7);
    const campaign = Number(req.nextUrl.searchParams.get("campaign"));
    const sb = getServiceClient();
    let pq = sb.from("vendor_prospects").select("id,company_name,trading_name,status,next_step_at,shortlist_rank,created_at").limit(5000);
    if (Number.isInteger(campaign) && campaign > 0) pq = pq.eq("campaign_id", campaign);
    const [p, ev] = await Promise.all([pq, sb.from("prospect_events").select("prospect_id,kind,to_status,at").gte("at", `${since}T00:00:00Z`).limit(5000)]);
    if (p.error || ev.error) return apiErrorResponse(p.error ?? ev.error);
    return NextResponse.json(buildSummary(p.data ?? [], ev.data ?? [], today, since));
  } catch (e) {
    return apiErrorResponse(e);
  }
}
