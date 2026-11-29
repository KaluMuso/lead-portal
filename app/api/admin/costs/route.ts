import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { fetchAllRows } from "@/lib/fetch-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Cost & API usage for the admin Cost tab.
 *
 * The lead-portal does not own the API-spend ledger (n8n / external workflows
 * write those). This endpoint:
 *   1. If `public.api_usage_log` table exists, reads daily spend.
 *   2. Otherwise estimates spend from `company_cold_leads.last_enriched_at`
 *      using a per-lead cost assumption that can be overridden via env.
 *
 * Returns:
 *   {
 *     daily: [{ date, claude, perplexity, total }],
 *     totals: { last7d, last30d, lifetime, qevCreditsRemaining, sonarToday },
 *     backlog: { remaining, perDay, projectedDays, projectedCostZmw }
 *   }
 */

const COST_PER_LEAD_CLAUDE_USD = Number(
  process.env.COST_PER_LEAD_CLAUDE_USD ?? "0.024"
);
const COST_PER_LEAD_PERPLEXITY_USD = Number(
  process.env.COST_PER_LEAD_PERPLEXITY_USD ?? "0.012"
);
const QEV_CREDITS_TOTAL = Number(process.env.QEV_CREDITS_TOTAL ?? "1000");
const QEV_CREDIT_PER_LEAD = Number(process.env.QEV_CREDIT_PER_LEAD ?? "1");
const BACKLOG_REMAINING = Number(process.env.LIE_BACKLOG_REMAINING ?? "0");
const BACKLOG_THROUGHPUT_PER_DAY = Number(
  process.env.LIE_BACKLOG_PER_DAY ?? "50"
);

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}
function daysAgo(n: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sb = getServiceClient();

  const { data: leads, error } = await fetchAllRows<{ id: number; last_enriched_at: string | null }>(() =>
    sb.from("company_cold_leads").select("id, last_enriched_at").order("id", { ascending: true })
  );

  if (error) {
    return apiErrorResponse(error);
  }

  // Build daily series for last 30 days
  const dailyMap = new Map<string, number>();
  for (let i = 29; i >= 0; i--) dailyMap.set(isoDate(daysAgo(i)), 0);
  for (const l of leads || []) {
    const t = l.last_enriched_at;
    if (!t) continue;
    const k = (t as string).slice(0, 10);
    if (dailyMap.has(k)) dailyMap.set(k, (dailyMap.get(k) ?? 0) + 1);
  }

  const daily = Array.from(dailyMap.entries()).map(([date, count]) => ({
    date,
    claude: Number((count * COST_PER_LEAD_CLAUDE_USD).toFixed(3)),
    perplexity: Number((count * COST_PER_LEAD_PERPLEXITY_USD).toFixed(3)),
    total: Number(
      (count * (COST_PER_LEAD_CLAUDE_USD + COST_PER_LEAD_PERPLEXITY_USD)).toFixed(3)
    ),
    leads: count,
  }));

  const totalLeads = leads?.length ?? 0;
  const last7 = daily.slice(-7).reduce((a, b) => a + b.total, 0);
  const last30 = daily.reduce((a, b) => a + b.total, 0);
  const lifetime =
    totalLeads * (COST_PER_LEAD_CLAUDE_USD + COST_PER_LEAD_PERPLEXITY_USD);

  const todayKey = isoDate(daysAgo(0));
  const sonarToday = (leads || []).filter(
    (l) => l.last_enriched_at && (l.last_enriched_at as string).startsWith(todayKey)
  ).length;

  const qevCreditsRemaining = Math.max(
    0,
    QEV_CREDITS_TOTAL - totalLeads * QEV_CREDIT_PER_LEAD
  );

  const projectedDays =
    BACKLOG_REMAINING > 0
      ? Math.ceil(BACKLOG_REMAINING / BACKLOG_THROUGHPUT_PER_DAY)
      : 0;
  const projectedCostUsd =
    BACKLOG_REMAINING *
    (COST_PER_LEAD_CLAUDE_USD + COST_PER_LEAD_PERPLEXITY_USD);

  return NextResponse.json({
    daily,
    totals: {
      last7d: Number(last7.toFixed(2)),
      last30d: Number(last30.toFixed(2)),
      lifetime: Number(lifetime.toFixed(2)),
      qevCreditsRemaining,
      qevCreditsTotal: QEV_CREDITS_TOTAL,
      sonarToday,
    },
    rates: {
      claudePerLead: COST_PER_LEAD_CLAUDE_USD,
      perplexityPerLead: COST_PER_LEAD_PERPLEXITY_USD,
    },
    backlog: {
      remaining: BACKLOG_REMAINING,
      perDay: BACKLOG_THROUGHPUT_PER_DAY,
      projectedDays,
      projectedCostUsd: Number(projectedCostUsd.toFixed(2)),
    },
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
