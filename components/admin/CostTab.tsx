"use client";

import useSWR from "swr";
import { Coins, Cpu, FlaskConical, Timer } from "lucide-react";
import { StatTile } from "@/components/ui/StatTile";
import { StackedBarChartCard } from "@/components/charts/StackedBarChartCard";
import { Card, CardEyebrow, CardTitle } from "@/components/ui/Card";
import type { AnalyticsResponse, CostsResponse } from "@/lib/admin-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

const fmtUsd = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DEAL_VALUE_USD = Number(process.env.NEXT_PUBLIC_DEAL_VALUE_USD ?? "5000");

export function CostTab() {
  const { data, error, isLoading } = useSWR<CostsResponse>(
    "/api/admin/costs",
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 120_000 }
  );

  const { data: analytics } = useSWR<AnalyticsResponse>("/api/admin/analytics", fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 120_000,
  });

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        Couldn&apos;t load cost data: {String(error.message ?? error)}.
      </Card>
    );
  }

  const t = data?.totals;
  const qevPct =
    t && t.qevCreditsTotal > 0
      ? Math.round((t.qevCreditsRemaining / t.qevCreditsTotal) * 100)
      : 0;

  const totalLeads = analytics?.kpis?.total ?? analytics?.kpis?.totalLeads ?? 0;
  const outreachSent = analytics?.kpis?.outreachSent ?? 0;
  const replied = analytics?.kpis?.replied ?? 0;
  const lifetimeUsd = t?.lifetime ?? 0;
  const costPerEnriched =
    totalLeads > 0 ? Number((lifetimeUsd / totalLeads).toFixed(3)) : null;
  const costPerSent =
    outreachSent > 0 ? Number((lifetimeUsd / outreachSent).toFixed(3)) : null;
  const costPerReply =
    replied > 0 ? Number((lifetimeUsd / replied).toFixed(3)) : null;
  const breakevenReplies =
    costPerReply && costPerReply > 0
      ? Math.ceil(DEAL_VALUE_USD / costPerReply)
      : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="OpenRouter spend (7d)"
          value={t?.last7d ? `$${t.last7d.toFixed(2)}` : "$0.00"}
          loading={isLoading}
          icon={<Cpu className="h-4 w-4" />}
          hint="Claude + Perplexity, last 7 days"
        />
        <StatTile
          label="OpenRouter spend (30d)"
          value={t?.last30d ? `$${t.last30d.toFixed(2)}` : "$0.00"}
          loading={isLoading}
          icon={<Coins className="h-4 w-4" />}
          hint="Total inference + research"
        />
        <StatTile
          label="QEV credits remaining"
          value={t?.qevCreditsRemaining ?? 0}
          loading={isLoading}
          icon={<FlaskConical className="h-4 w-4" />}
          hint={`${qevPct}% of ${t?.qevCreditsTotal ?? 0}`}
        />
        <StatTile
          label="Sonar searches today"
          value={t?.sonarToday ?? 0}
          loading={isLoading}
          icon={<Timer className="h-4 w-4" />}
          hint="Perplexity research lookups"
        />
      </div>

      <StackedBarChartCard
        title="Cost per day by model"
        description="Claude (orange) and Perplexity (muted) spend, last 30 days · USD"
        data={data?.daily ?? []}
        categoryKey="date"
        loading={isLoading}
        height={280}
        formatCategory={(d) =>
          new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" })
        }
        formatValue={(v) => fmtUsd(v)}
        series={[
          { key: "claude", label: "Claude Sonnet 4.5", color: "#cd5c34" },
          { key: "perplexity", label: "Perplexity Sonar", color: "#94a3b8" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card padding="lg">
          <CardEyebrow>Lifetime spend</CardEyebrow>
          <div className="mt-3 text-3xl font-semibold tabular-nums">
            {t ? fmtUsd(t.lifetime) : "—"}
          </div>
          <div className="mt-1 text-sm text-muted">
            Total OpenRouter + Perplexity spend across all leads enriched.
          </div>
          {data?.rates && (
            <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-elevated border border-line p-3">
                <dt className="text-muted">Claude / lead</dt>
                <dd className="text-sm font-medium tabular-nums mt-1">
                  ${data.rates.claudePerLead.toFixed(3)}
                </dd>
              </div>
              <div className="rounded-lg bg-elevated border border-line p-3">
                <dt className="text-muted">Perplexity / lead</dt>
                <dd className="text-sm font-medium tabular-nums mt-1">
                  ${data.rates.perplexityPerLead.toFixed(3)}
                </dd>
              </div>
            </dl>
          )}
        </Card>

        <Card padding="lg">
          <CardEyebrow>Backlog projection</CardEyebrow>
          <CardTitle className="mt-3 normal-case tracking-tight text-ink text-base">
            Yellow Pages / scraping queue
          </CardTitle>
          {data?.backlog.remaining ? (
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-semibold tabular-nums">
                  {data.backlog.projectedDays}
                </span>
                <span className="text-sm text-muted">days to clear</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-line overflow-hidden">
                <div
                  className="h-full rounded-full bg-convergeo-orange"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((data.backlog.perDay * 30) / Math.max(1, data.backlog.remaining) * 100)
                    )}%`,
                  }}
                />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-elevated border border-line p-3">
                  <dt className="text-muted">Remaining</dt>
                  <dd className="text-sm font-medium tabular-nums mt-1">
                    {data.backlog.remaining.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-lg bg-elevated border border-line p-3">
                  <dt className="text-muted">Per day</dt>
                  <dd className="text-sm font-medium tabular-nums mt-1">
                    {data.backlog.perDay}
                  </dd>
                </div>
                <div className="rounded-lg bg-elevated border border-line p-3">
                  <dt className="text-muted">Projected cost</dt>
                  <dd className="text-sm font-medium tabular-nums mt-1">
                    {fmtUsd(data.backlog.projectedCostUsd)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">
              Set <code className="text-xs px-1 py-0.5 rounded bg-elevated border border-line">LIE_BACKLOG_REMAINING</code>{" "}
              and{" "}
              <code className="text-xs px-1 py-0.5 rounded bg-elevated border border-line">LIE_BACKLOG_PER_DAY</code> to
              project days-to-clear.
            </p>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card padding="lg">
          <CardEyebrow>Cost per lead enriched</CardEyebrow>
          <div className="mt-3 text-2xl font-semibold tabular-nums">
            {costPerEnriched != null ? fmtUsd(costPerEnriched) : "—"}
          </div>
          <p className="mt-2 text-xs text-muted">
            Lifetime OpenRouter estimate ÷ total leads · proxies Sonar + Claude stack before QEV line-item.
          </p>
        </Card>
        <Card padding="lg">
          <CardEyebrow>Cost per lead sent</CardEyebrow>
          <div className="mt-3 text-2xl font-semibold tabular-nums">
            {costPerSent != null ? fmtUsd(costPerSent) : "—"}
          </div>
          <p className="mt-2 text-xs text-muted">
            Allocating the same lifetime estimate across outreach-sent cohort ({outreachSent} rows).
          </p>
        </Card>
        <Card padding="lg">
          <CardEyebrow>ROI framing</CardEyebrow>
          <p className="mt-2 text-xs text-muted">
            If one closed deal nets{" "}
            <span className="text-ink font-medium tabular-nums">{fmtUsd(DEAL_VALUE_USD)}</span>{" "}
            (<code className="text-[10px] px-1 rounded bg-elevated border border-line">NEXT_PUBLIC_DEAL_VALUE_USD</code>
            ), and cost-per-reply is{" "}
            <span className="text-ink font-medium">{costPerReply != null ? fmtUsd(costPerReply) : "—"}</span>, you need
            roughly{" "}
            <span className="text-ink font-semibold tabular-nums">
              {breakevenReplies ?? "—"}
            </span>{" "}
            replies to break even on inference spend alone.
          </p>
          {breakevenReplies != null && replied > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-muted mb-1">
                <span>Replies so far</span>
                <span className="tabular-nums">
                  {replied} / {breakevenReplies}
                </span>
              </div>
              <div className="h-2 rounded-full bg-line overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500/80"
                  style={{
                    width: `${Math.min(100, Math.round((replied / breakevenReplies) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </Card>
      </div>

      <p className="text-[11px] text-muted">
        Spend is estimated from per-lead averages (
        <code className="px-1 rounded bg-elevated border border-line">COST_PER_LEAD_*</code> env vars).
        For exact figures, plug a real API-usage table into <code>/api/admin/costs</code>.
      </p>
    </div>
  );
}
