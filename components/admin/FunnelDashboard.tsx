"use client";

import useSWR from "swr";
import { useState } from "react";
import {
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  Tooltip,
  LabelList,
  Cell,
} from "recharts";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { colorForIndex } from "@/lib/chart-colors";
const fetcher = ([url, range]: [string, string]) =>
  fetch(`${url}?range=${range}`, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function FunnelDashboard() {
  const [range, setRange] = useState("30");
  const { data, error, isLoading } = useSWR(
    ["/api/admin/funnel", range] as const,
    fetcher,
    { revalidateOnFocus: false }
  );

  const stages = data?.stages ?? [];
  const chartData = stages.map(
    (s: { name: string; value: number }, i: number) => ({
      name: s.name,
      value: Math.max(0, s.value),
      fill: colorForIndex(i),
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "7", label: "7d" },
          { id: "30", label: "30d" },
          { id: "90", label: "90d" },
          { id: "all", label: "All time" },
        ].map((r) => (
          <Button
            key={r.id}
            size="sm"
            variant={range === r.id ? "primary" : "secondary"}
            onClick={() => setRange(r.id)}
          >
            {r.label}
          </Button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{String((error as Error).message)}</p>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card padding="md" className="xl:col-span-2">
          <CardEyebrow>Conversion funnel</CardEyebrow>
          <p className="text-xs text-muted mt-1 mb-4">
            Cohort by enrichment date in range · stages are contextual counts
          </p>
          {isLoading ? (
            <Skeleton className="h-[340px] w-full" />
          ) : chartData.length === 0 ? (
            <p className="text-muted text-sm">No funnel data.</p>
          ) : (
            <div className="w-full min-h-[340px]" role="img" aria-label="Conversion funnel chart">
              <ResponsiveContainer width="100%" height={340}>
                <FunnelChart margin={{ top: 16, right: 100, bottom: 16, left: 16 }}>
                  <Tooltip
                    contentStyle={{
                      background: "rgb(var(--chart-tooltip-bg))",
                      border: "1px solid rgb(var(--chart-tooltip-border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Funnel dataKey="value" data={chartData} isAnimationActive>
                    <LabelList position="right" fill="rgb(var(--fg-muted))" dataKey="name" />
                    {chartData.map((entry: { fill: string }, index: number) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card padding="md">
          <CardEyebrow>Drop-off vs previous stage</CardEyebrow>
          <ul className="mt-4 space-y-3 text-sm">
            {(data?.dropoffs ?? []).map(
              (
                d: { from: string; to: string; dropoffPct: number },
                i: number
              ) => (
                <li key={i} className="flex justify-between gap-2 border-b border-line/70 pb-2 last:border-0">
                  <span className="text-muted">
                    {d.from} → {d.to}
                  </span>
                  <span className="tabular-nums font-medium">{d.dropoffPct}%</span>
                </li>
              )
            )}
          </ul>

          <CardEyebrow className="mt-8">Time to next stage (avg hours)</CardEyebrow>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Enriched → sent</dt>
              <dd className="tabular-nums font-medium">
                {data?.timingHours?.enrichedToSent ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Sent → replied</dt>
              <dd className="tabular-nums font-medium">
                {data?.timingHours?.sentToReplied ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Replied → meeting</dt>
              <dd className="tabular-nums font-medium">
                {data?.timingHours?.repliedToMeeting ?? "—"}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
