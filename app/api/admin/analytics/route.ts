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
  updated_at: string | null;
  company_name: string | null;
  trading_name: string | null;
  notes: string | null;
  whatsapp_body: string | null;
  replied_at: string | null;
  meeting_booked_at: string | null;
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

function hasReplied(l: LeadRow): boolean {
  if (l.replied_at) return true;
  const s = l.pipeline_status;
  return s === "replied" || s === "meeting_booked";
}

function hasMeetingBooked(l: LeadRow): boolean {
  if (l.meeting_booked_at) return true;
  return l.pipeline_status === "meeting_booked";
}

function activityTimestamp(l: LeadRow): string | null {
  return l.updated_at || l.last_enriched_at || l.created_at;
}

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();

  const selectCols = [
    "id",
    "pipeline_status",
    "email_verification_status",
    "sector",
    "primary_city",
    "digital_score",
    "last_enriched_at",
    "created_at",
    "sent_at",
    "updated_at",
    "company_name",
    "trading_name",
    "notes",
    "whatsapp_body",
    "contact_email",
    "whatsapp",
    "facebook",
    "linkedin",
    "instagram",
    "summary",
    "conversion_trigger",
    "replied_at",
    "meeting_booked_at",
  ].join(", ");

  const { data, error } = await sb
    .from("company_cold_leads")
    .select(selectCols)
    .limit(8000);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const leads = (data || []) as unknown as LeadRow[];

  const total = leads.length;
  const awaitingApproval = leads.filter((l) => l.pipeline_status === "awaiting_approval").length;
  const sentStrict = leads.filter((l) => l.pipeline_status === "sent").length;
  const replied = leads.filter(hasReplied).length;
  const meetingsBooked = leads.filter(hasMeetingBooked).length;

  const outreachDenominator = leads.filter((l) =>
    ["sent", "replied", "meeting_booked"].includes(l.pipeline_status || "")
  ).length;
  const replyRate =
    outreachDenominator === 0 ? 0 : Number(((replied / outreachDenominator) * 100).toFixed(1));

  const outreachSent = leads.filter((l) =>
    ["sent", "replied", "meeting_booked"].includes(l.pipeline_status || "")
  ).length;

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

  const statusCounts = new Map<string, number>();
  for (const l of leads) {
    const s = l.pipeline_status || "new";
    statusCounts.set(s, (statusCounts.get(s) ?? 0) + 1);
  }
  const funnel = FUNNEL_ORDER.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  })).filter((row) => row.count > 0);

  const verCounts = new Map<string, number>();
  for (const l of leads) {
    const s = l.email_verification_status || "no_email";
    verCounts.set(s, (verCounts.get(s) ?? 0) + 1);
  }
  const verification = Array.from(verCounts.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);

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

  const sendVelocity: Array<{ date: string; email: number; whatsapp: number }> = [];
  for (let i = 29; i >= 0; i--) {
    const date = isoDate(daysAgo(i));
    let email = 0;
    let whatsapp = 0;
    for (const l of leads) {
      if (!l.sent_at || l.sent_at.slice(0, 10) !== date) continue;
      if (l.whatsapp_body && String(l.whatsapp_body).trim()) whatsapp += 1;
      else email += 1;
    }
    sendVelocity.push({ date, email, whatsapp });
  }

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
  const createdSpark = spark14((l) => l.created_at);

  const sectorCounts = new Map<string, number>();
  for (const l of leads) {
    if (!l.sector) continue;
    sectorCounts.set(l.sector, (sectorCounts.get(l.sector) ?? 0) + 1);
  }
  const sectors = Array.from(sectorCounts.entries())
    .map(([sector, count]) => ({ sector, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const cityCounts = new Map<string, number>();
  for (const l of leads) {
    if (!l.primary_city) continue;
    cityCounts.set(l.primary_city, (cityCounts.get(l.primary_city) ?? 0) + 1);
  }
  const cities = Array.from(cityCounts.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const scoreDistribution = SCORE_BUCKETS.map(({ bucket, min, max }) => ({
    bucket,
    count: leads.filter(
      (l) =>
        typeof l.digital_score === "number" &&
        l.digital_score >= min &&
        l.digital_score <= max
    ).length,
  }));

  const scoreHistogramDetailed = Array.from({ length: 10 }, (_, i) => ({
    bucket: `${i * 10}–${i * 10 + 9}`,
    count: 0,
  }));
  for (const l of leads) {
    if (typeof l.digital_score !== "number") continue;
    const idx = Math.min(9, Math.floor(l.digital_score / 10));
    scoreHistogramDetailed[idx].count += 1;
  }

  const sectorScoreAgg = new Map<string, { sum: number; n: number }>();
  for (const l of leads) {
    if (!l.sector || typeof l.digital_score !== "number") continue;
    const cur = sectorScoreAgg.get(l.sector) ?? { sum: 0, n: 0 };
    cur.sum += l.digital_score;
    cur.n += 1;
    sectorScoreAgg.set(l.sector, cur);
  }
  const topSectorsByAvgScore = Array.from(sectorScoreAgg.entries())
    .map(([sector, { sum, n }]) => ({
      sector,
      avgScore: Number((sum / n).toFixed(1)),
      count: n,
    }))
    .sort((a, b) => b.avgScore - a.avgScore)
    .slice(0, 5);

  const PIPELINE_DONUT_ORDER = [
    "awaiting_approval",
    "sent",
    "skipped",
    "replied",
    "meeting_booked",
    "unsubscribed",
  ];
  const pipelineDonut = PIPELINE_DONUT_ORDER.map((status) => ({
    status,
    count: statusCounts.get(status) ?? 0,
  })).filter((r) => r.count > 0);

  const recentActivity = [...leads]
    .map((l) => ({ l, at: activityTimestamp(l) }))
    .filter((x): x is { l: LeadRow; at: string } => Boolean(x.at))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 10)
    .map(({ l, at }) => {
      const name = l.trading_name || l.company_name || `Lead #${l.id}`;
      const status = l.pipeline_status || "new";
      return {
        id: l.id,
        label: `${name} · ${status.replace(/_/g, " ")}`,
        pipeline_status: status,
        at,
      };
    });

  return NextResponse.json({
    kpis: {
      total,
      awaiting: awaitingApproval,
      awaitingApproval,
      sent: sentStrict,
      sentStrict,
      replied,
      meetingsBooked,
      replyRate,
      totalLeads: total,
      sent7d,
      sentDelta,
      enrichedSpark,
      sentSpark,
      createdSpark,
      outreachSent,
    },
    funnel,
    verification,
    daily,
    sendVelocity,
    sectors,
    cities,
    scoreDistribution,
    scoreHistogramDetailed,
    topSectorsByAvgScore,
    pipelineDonut,
    recentActivity,
    generatedAt: new Date().toISOString(),
  });
}
