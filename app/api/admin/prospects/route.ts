import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { lusakaToday, sortDue, TERMINAL_STATUSES } from "@/lib/prospects/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?view=due|all &campaign=<id> &status= &q= */
export async function GET(req: NextRequest) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const sp = req.nextUrl.searchParams;
    const view = sp.get("view") === "all" ? "all" : "due";
    const sb = getServiceClient();
    const camps = await sb.from("prospect_campaigns").select("id,name").order("id", { ascending: false });
    if (camps.error) return apiErrorResponse(camps.error);
    let q = sb
      .from("vendor_prospects")
      .select("*, prospect_drafts(id,channel,template_key,subject,body,state,approved_at)")
      .order("shortlist_rank", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true })
      .limit(1000);
    const campaign = Number(sp.get("campaign"));
    if (Number.isInteger(campaign) && campaign > 0) q = q.eq("campaign_id", campaign);
    const status = sp.get("status");
    if (status) q = q.eq("status", status);
    const text = sp.get("q")?.trim().replace(/[,()%]/g, "");
    if (text) q = q.or(`company_name.ilike.%${text}%,trading_name.ilike.%${text}%,area.ilike.%${text}%`);
    const { data, error } = await q;
    if (error) return apiErrorResponse(error);
    const today = lusakaToday();
    let rows = (data ?? []) as Array<Record<string, unknown> & { id: number; status: string; next_step_at: string | null; shortlist_rank: number | null }>;
    if (view === "due") rows = sortDue(rows, today);
    else rows = rows.filter((r) => r.status !== undefined);
    const dueCount = ((data ?? []) as typeof rows).filter(
      (r) => r.next_step_at && r.next_step_at <= today && !(TERMINAL_STATUSES as readonly string[]).includes(r.status)
    ).length;
    return NextResponse.json({ prospects: rows, campaigns: camps.data, today, dueCount });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
