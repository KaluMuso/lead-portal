"use client";

import useSWR from "swr";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { BarChartCard } from "@/components/charts/BarChartCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { humanize } from "@/lib/utils";

const fetcher = (url: string) =>
  fetch(url, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function GeographyDashboard() {
  const { data, error, isLoading } = useSWR("/api/admin/geography", fetcher, {
    revalidateOnFocus: false,
  });

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        {(error as Error).message}
      </Card>
    );
  }

  type Bubble = { name: string; x: number; y: number; r: number; count: number };
  const bubbles: Bubble[] = data?.mapBubbles ?? [];

  return (
    <div className="space-y-6">
      <Card padding="md">
        <CardEyebrow>Zambia · lead density</CardEyebrow>
        <p className="text-xs text-muted mt-1 mb-4">
          Bubble area scales with lead count per province (approximate positions).
        </p>
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <svg viewBox="0 0 100 100" className="w-full max-h-[420px] text-ink" aria-hidden>
            <rect x="8" y="10" width="84" height="80" rx="4" fill="none" stroke="rgb(var(--border-strong))" strokeWidth="0.4" />
            {bubbles.map((b: Bubble) => (
              <g key={b.name}>
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill="rgba(205,92,52,0.22)"
                  stroke="#cd5c34"
                  strokeWidth="0.35"
                />
                <text
                  x={b.x}
                  y={b.y + 2}
                  textAnchor="middle"
                  className="fill-ink"
                  style={{ fontSize: "3px" }}
                >
                  {b.count || ""}
                </text>
              </g>
            ))}
          </svg>
        )}
      </Card>

      <BarChartCard
        title="Top cities"
        description="Lead count · ranked"
        data={(data?.cities ?? []).map((c: { city: string }) => ({
          ...c,
          cityLabel: humanize(c.city),
        }))}
        categoryKey="cityLabel"
        valueKey="count"
        layout="horizontal"
        loading={isLoading}
        height={Math.min(420, 40 + (data?.cities?.length ?? 8) * 28)}
        showLabels
      />

      <Card padding="md">
        <CardEyebrow>Province coverage gaps</CardEyebrow>
        <p className="text-xs text-muted mt-1 mb-4">
          Provinces with no leads yet — outbound sales opportunity.
        </p>
        {isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (data?.provinceCoverageGaps ?? []).length === 0 ? (
          <p className="text-sm text-muted">All benchmark provinces have at least one lead (heuristic).</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {(data?.provinceCoverageGaps ?? []).map((p: string) => (
              <li
                key={p}
                className="rounded-full px-3 py-1 text-xs border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-100"
              >
                {p}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
