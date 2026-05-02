import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Lead = {
  lead_source: string | null;
  source: string | null;
  digital_score: number | null;
  pipeline_status: string | null;
  sent_at: string | null;
  replied_at: string | null;
};

function sourceOf(l: Lead) {
  const raw = l.lead_source || l.source;
  return (raw && String(raw).trim()) || "Yellow Pages";
}

function hasReplied(l: Lead) {
  if (l.replied_at) return true;
  return l.pipeline_status === "replied" || l.pipeline_status === "meeting_booked";
}

function aggregateSources(leads: Lead[]) {
  const by = new Map<
    string,
    { source: string; count: number; scoreSum: number; scoreN: number; sent: number; replied: number }
  >();

  for (const l of leads) {
    const src = sourceOf(l);
    if (!by.has(src)) {
      by.set(src, { source: src, count: 0, scoreSum: 0, scoreN: 0, sent: 0, replied: 0 });
    }
    const g = by.get(src)!;
    g.count += 1;
    if (typeof l.digital_score === "number") {
      g.scoreSum += l.digital_score;
      g.scoreN += 1;
    }
    if (l.sent_at) {
      g.sent += 1;
      if (hasReplied(l)) g.replied += 1;
    }
  }

  const rows = Array.from(by.values()).map((g) => ({
    source: g.source,
    count: g.count,
    avgScore: g.scoreN ? Math.round((g.scoreSum / g.scoreN) * 10) / 10 : null,
    replyRate: g.sent === 0 ? null : Math.round((g.replied / g.sent) * 1000) / 10,
    costPerLeadUsd: null as number | null,
  }));

  return NextResponse.json({
    sources: rows.sort((a, b) => b.count - a.count),
    generatedAt: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select("lead_source, source, digital_score, pipeline_status, sent_at, replied_at")
    .limit(8000);

  if (error) {
    const { data: fb, error: e2 } = await sb
      .from("company_cold_leads")
      .select("digital_score, pipeline_status, sent_at, replied_at")
      .limit(8000);
    if (e2) return NextResponse.json({ error: e2.message }, { status: 500 });
    const leads = ((fb || []) as unknown as Omit<Lead, "lead_source" | "source">[]).map((l) => ({
      ...l,
      lead_source: null,
      source: null,
    })) as Lead[];
    return aggregateSources(leads);
  }

  return aggregateSources((data || []) as Lead[]);
}
