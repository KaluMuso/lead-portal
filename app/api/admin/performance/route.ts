import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { fetchAllRows } from "@/lib/fetch-all";
import { hasReplied } from "@/lib/pipeline-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Lead = {
  id: number;
  sector: string | null;
  digital_score: number | null;
  pipeline_status: string | null;
  sent_at: string | null;
  replied_at: string | null;
  whatsapp_body: string | null;
  prompt_version?: string | null;
};

function scoreBand(s: number | null) {
  if (s === null || s === undefined) return "unknown";
  if (s <= 30) return "0–30";
  if (s < 70) return "31–69";
  return "70+";
}

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();

  let leads: Lead[] = [];
  const full = await fetchAllRows<Lead>(() =>
    sb
      .from("company_cold_leads")
      .select(
        "id, sector, digital_score, pipeline_status, sent_at, replied_at, whatsapp_body, prompt_version"
      )
      .order("id", { ascending: true })
  );

  if (full.error) {
    const basic = await fetchAllRows<Lead>(() =>
      sb
        .from("company_cold_leads")
        .select("id, sector, digital_score, pipeline_status, sent_at, replied_at, whatsapp_body")
        .order("id", { ascending: true })
    );
    if (basic.error) return apiErrorResponse(basic.error);
    leads = basic.data;
  } else {
    leads = full.data;
  }

  const emailLeads = leads.filter(
    (l) => l.sent_at && !(l.whatsapp_body && String(l.whatsapp_body).trim())
  );
  const waLeads = leads.filter((l) => l.sent_at && l.whatsapp_body && String(l.whatsapp_body).trim());

  const summarize = (subset: Lead[]) => {
    const sent = subset.length;
    const replied = subset.filter(hasReplied).length;
    const rate = sent === 0 ? 0 : Math.round((replied / sent) * 1000) / 10;
    return { sent, replies: replied, replyRate: rate };
  };

  const byHour = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    replies: leads.filter(
      (l) => l.replied_at && new Date(l.replied_at).getHours() === hour
    ).length,
  }));

  const sectorMap = new Map<string, { sent: number; replied: number }>();
  for (const l of leads) {
    if (!l.sent_at) continue;
    const sec = l.sector || "Unknown";
    if (!sectorMap.has(sec)) sectorMap.set(sec, { sent: 0, replied: 0 });
    const g = sectorMap.get(sec)!;
    g.sent += 1;
    if (hasReplied(l)) g.replied += 1;
  }
  const bySector = Array.from(sectorMap.entries())
    .map(([sector, v]) => ({
      sector,
      sent: v.sent,
      replyRate: v.sent === 0 ? 0 : Math.round((v.replied / v.sent) * 1000) / 10,
    }))
    .sort((a, b) => b.sent - a.sent)
    .slice(0, 15);

  const bandMap = new Map<string, { sent: number; replied: number }>();
  for (const l of leads) {
    if (!l.sent_at) continue;
    const b = scoreBand(l.digital_score);
    if (!bandMap.has(b)) bandMap.set(b, { sent: 0, replied: 0 });
    const g = bandMap.get(b)!;
    g.sent += 1;
    if (hasReplied(l)) g.replied += 1;
  }
  const byScoreBand = Array.from(bandMap.entries()).map(([band, v]) => ({
    band,
    sent: v.sent,
    replyRate: v.sent === 0 ? 0 : Math.round((v.replied / v.sent) * 1000) / 10,
  }));

  const promptMap = new Map<string, { sent: number; replied: number }>();
  for (const l of leads) {
    if (!l.sent_at) continue;
    const pv = l.prompt_version || "default";
    if (!promptMap.has(pv)) promptMap.set(pv, { sent: 0, replied: 0 });
    const g = promptMap.get(pv)!;
    g.sent += 1;
    if (hasReplied(l)) g.replied += 1;
  }
  const byPrompt = Array.from(promptMap.entries()).map(([prompt_version, v]) => ({
    prompt_version,
    sent: v.sent,
    replyRate: v.sent === 0 ? 0 : Math.round((v.replied / v.sent) * 1000) / 10,
  }));

  let abTest: Array<Record<string, unknown>> = [];
  const { data: viewData, error: viewErr } = await sb.from("v_ab_test_reply_rates").select("*").limit(50);
  if (!viewErr && viewData) abTest = viewData as Array<Record<string, unknown>>;

  return NextResponse.json({
    email: summarize(emailLeads),
    whatsapp: summarize(waLeads),
    byHour,
    bySector,
    byScoreBand,
    byPrompt,
    abTest,
    generatedAt: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}
