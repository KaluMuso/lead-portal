import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Lead = {
  id: number;
  pipeline_status: string | null;
  last_enriched_at: string | null;
  created_at: string | null;
  sent_at: string | null;
  replied_at: string | null;
  meeting_booked_at: string | null;
};

function inRange(iso: string | null, start: number, end: number) {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= start && t <= end;
}

function hasReplied(l: Lead) {
  if (l.replied_at) return true;
  const s = l.pipeline_status;
  return s === "replied" || s === "meeting_booked";
}

function hasMeeting(l: Lead) {
  if (l.meeting_booked_at) return true;
  return l.pipeline_status === "meeting_booked";
}

function hoursBetween(a: string | null, b: string | null) {
  if (!a || !b) return null;
  const ms = new Date(b).getTime() - new Date(a).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  return ms / (1000 * 60 * 60);
}

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const range = req.nextUrl.searchParams.get("range") || "30";
  const now = Date.now();
  let start = 0;
  if (range === "7") start = now - 7 * 24 * 60 * 60 * 1000;
  else if (range === "30") start = now - 30 * 24 * 60 * 60 * 1000;
  else if (range === "90") start = now - 90 * 24 * 60 * 60 * 1000;
  else start = 0;

  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select("id, pipeline_status, last_enriched_at, created_at, sent_at, replied_at, meeting_booked_at")
    .limit(8000);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const leads = (data || []) as Lead[];

  const cohort = leads.filter((l) => {
    if (range === "all") return true;
    const ts = l.last_enriched_at || l.created_at;
    return inRange(ts, start, now);
  });

  const enriched = cohort.length;
  const awaiting = cohort.filter((l) => l.pipeline_status === "awaiting_approval").length;
  const approvedSent = cohort.filter((l) =>
    ["approved", "sent", "replied", "meeting_booked"].includes(l.pipeline_status || "")
  ).length;
  const replied = cohort.filter(hasReplied).length;
  const meeting = cohort.filter(hasMeeting).length;
  const won = cohort.filter((l) => l.pipeline_status === "won").length;

  const stages = [
    { key: "enriched", name: "Leads enriched", value: enriched },
    { key: "awaiting", name: "Awaiting approval", value: awaiting },
    { key: "approved_sent", name: "Approved & sent", value: approvedSent },
    { key: "replied", name: "Replied", value: replied },
    { key: "meeting", name: "Meeting booked", value: meeting },
    { key: "won", name: "Won", value: won },
  ];

  const dropoffs = stages.slice(1).map((s, i) => {
    const prev = stages[i].value;
    const cur = s.value;
    const pct = prev === 0 ? 0 : Math.round(((prev - cur) / prev) * 1000) / 10;
    return { from: stages[i].name, to: s.name, dropoffPct: pct };
  });

  const enrichedToSent = cohort
    .map((l) => hoursBetween(l.last_enriched_at || l.created_at, l.sent_at))
    .filter((h): h is number => h !== null);
  const sentToReply = cohort
    .map((l) => hoursBetween(l.sent_at, l.replied_at))
    .filter((h): h is number => h !== null);
  const replyToMeet = cohort
    .map((l) => hoursBetween(l.replied_at, l.meeting_booked_at))
    .filter((h): h is number => h !== null);

  const avg = (arr: number[]) =>
    arr.length === 0 ? 0 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  return NextResponse.json({
    range,
    stages,
    dropoffs,
    timingHours: {
      enrichedToSent: avg(enrichedToSent),
      sentToReplied: avg(sentToReply),
      repliedToMeeting: avg(replyToMeet),
    },
    generatedAt: new Date().toISOString(),
  });
}
