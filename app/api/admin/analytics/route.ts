import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type LeadRow = {
  id: number;
  pipeline_status: string | null;
  email_verification_status: string | null;
  sector: string | null;
  primary_city: string | null;
  digital_score: number | null;
  last_enriched_at: string | null;
  created_at: string | null;
  sent_at: string | null;
};

const FUNNEL_ORDER = [
  "new",
  "awaiting_approval",
  "approved",
  "sent",
  "replied",
  "meeting_booked",
];

const SCORE_BUCKETS: Array<{ bucket: string; min: number; max: number }> = [
  { bucket: "0-19", min: 0, max: 19 },
  { bucket: "20-39", min: 20, max: 39 },
  { bucket: "40-59", min: 40, max: 59 },
  { bucket: "60-79", min: 60, max: 79 },
  { bucket: "80-100", min: 80, max: 100 },
];

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();

  // Single fetch — analytics on hundreds of rows is cheap. Order by id desc.
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, pipeline_status, email_verification_status, sector, primary_city, digital_score, last_enriched_at, created_at, sent_at"
    )
    .limit(5000);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const leads = (data || []) as LeadRow[];

  // KPIs
  const total = leads.length;
  const awaiting = leads.filter((l) => l.pipeline_status === "awaiting_approval").length;

  const sevenDaysAgo = daysAgo(7).getTime();
  const fourteenDaysAgo = daysAgo(14).getTime();

  const sent7d = leads.filter(
    (l) => l.sent_at && new Date(l.sent_at).getTime() >= sevenDaysAgo
  ).length;
  const sentPrev7d = leads.filter(
    (l) =>
      l.sent_at &&
      new Date(l.sent_at).getTime() >= fourteenDaysAgo &&
      new Date(l.sent_at).getTime() < sevenDaysAgo
  ).length;
  const sentDelta =
    sentPrev7d === 0 ? null : ((sent7d - sentPrev7d) / sentPrev7d) * 100;

  const replied = leads.filter((l) => l.pipeline_status === "replied").length;
  const sent = leads.filter((l) => l.pipeline_status === "sent" || l.pipeline_status === "replied" || l.pipeline_status === "meeting_booked").length;
  const replyRate = sent === 0 ? 0 : (replied / sent) * 100;

  // Funnel — counts by status, in canonical order
  const statusCounts = new Map<string, number>();
  for (const l of leads) {
    const s = l.pipeline_status || "new";
    statusCounts.set(s, (statusCounts.get(s) ?? 0) + 1);
  }
  const funnel = FUNNEL_ORDER.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  })).filter((row) => row.count > 0);

  // Verification breakdown
  const verCounts = new Map<string, number>();
  for (const l of leads) {
    const s = l.email_verification_status || "no_email";
    verCounts.set(s, (verCounts.get(s) ?? 0) + 1);
  }
  const verification = Array.from(verCounts.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);

  // Daily enrichment volume — last 30 days
  const daily: Array<{ date: string; count: number }> = [];
  const dailyMap = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    dailyMap.set(isoDate(daysAgo(i)), 0);
  }
  for (const l of leads) {
    if (!l.last_enriched_at) continue;
    const key = l.last_enriched_at.slice(0, 10);
    if (dailyMap.has(key)) dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
  }
  for (const [date, count] of dailyMap) daily.push({ date, count });

  // 14-day spark series for KPIs
  const spark14 = (filter: (l: LeadRow) => string | null) => {
    const map = new Map<string, number>();
    for (let i = 13; i >= 0; i--) map.set(isoDate(daysAgo(i)), 0);
    for (const l of leads) {
      const ts = filter(l);
      if (!ts) continue;
      const key = ts.slice(0, 10);
      if (map.has(key)) map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.values());
  };
  const enrichedSpark = spark14((l) => l.last_enriched_at);
  const sentSpark = spark14((l) => l.sent_at);
  // Awaiting "spark" = cumulative awaiting count would require state history; show
  // a flat-ish series of created_at within the window as a stand-in for activity.
  const createdSpark = spark14((l) => l.created_at);

  // Sectors — top 8
  const sectorCounts = new Map<string, number>();
  for (const l of leads) {
    if (!l.sector) continue;
    sectorCounts.set(l.sector, (sectorCounts.get(l.sector) ?? 0) + 1);
  }
  const sectors = Array.from(sectorCounts.entries())
    .map(([sector, count]) => ({ sector, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Cities — top 10
  const cityCounts = new Map<string, number>();
  for (const l of leads) {
    if (!l.primary_city) continue;
    cityCounts.set(l.primary_city, (cityCounts.get(l.primary_city) ?? 0) + 1);
  }
  const cities = Array.from(cityCounts.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Score histogram
  const scoreDistribution = SCORE_BUCKETS.map(({ bucket, min, max }) => ({
    bucket,
    count: leads.filter(
      (l) =>
        typeof l.digital_score === "number" &&
        l.digital_score >= min &&
        l.digital_score <= max
    ).length,
  }));

  return NextResponse.json({
    kpis: {
      total,
      awaiting,
      sent7d,
      sentDelta,
      replyRate: Number(replyRate.toFixed(1)),
      enrichedSpark,
      sentSpark,
      createdSpark,
    },
    funnel,
    verification,
    daily,
    sectors,
    cities,
    scoreDistribution,
    generatedAt: new Date().toISOString(),
  });
}
