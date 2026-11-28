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
  conversion_trigger: string | null;
  pipeline_status: string | null;
  sent_at: string | null;
  replied_at: string | null;
};

function median(nums: number[]) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const { data, error } = await fetchAllRows<Lead>(() =>
    sb
      .from("company_cold_leads")
      .select("id, sector, digital_score, conversion_trigger, pipeline_status, sent_at, replied_at")
      .order("id", { ascending: true })
  );

  if (error) return apiErrorResponse(error);

  const leads = data;

  const bySector = new Map<
    string,
    {
      ids: number[];
      scores: number[];
      triggers: Map<string, number>;
      sent: number;
      replied: number;
    }
  >();

  for (const l of leads) {
    const sec = l.sector?.trim() || "Unknown";
    if (!bySector.has(sec)) {
      bySector.set(sec, { ids: [], scores: [], triggers: new Map(), sent: 0, replied: 0 });
    }
    const g = bySector.get(sec)!;
    g.ids.push(l.id);
    if (typeof l.digital_score === "number") g.scores.push(l.digital_score);
    if (l.conversion_trigger) {
      const t = l.conversion_trigger.trim().slice(0, 120);
      g.triggers.set(t, (g.triggers.get(t) ?? 0) + 1);
    }
    if (l.sent_at) {
      g.sent += 1;
      if (hasReplied(l)) g.replied += 1;
    }
  }

  const sectors = Array.from(bySector.entries()).map(([sector, v]) => {
    const avg =
      v.scores.length === 0
        ? null
        : Math.round((v.scores.reduce((a, b) => a + b, 0) / v.scores.length) * 10) / 10;
    const med = Math.round(median(v.scores) * 10) / 10;
    const topTriggers = Array.from(v.triggers.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([trigger, count]) => ({ trigger, count }));
    const replyRate = v.sent === 0 ? null : Math.round((v.replied / v.sent) * 1000) / 10;
    const sampleIds = [...v.ids].sort((a, b) => b - a).slice(0, 3);

    return {
      sector,
      count: v.ids.length,
      avgScore: avg,
      medianScore: med,
      topTriggers,
      replyRate,
      sampleIds,
    };
  });

  return NextResponse.json({
    sectors: sectors.sort((a, b) => b.count - a.count),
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
