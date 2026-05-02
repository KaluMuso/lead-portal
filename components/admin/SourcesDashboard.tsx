"use client";

import useSWR from "swr";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { BarChartCard } from "@/components/charts/BarChartCard";
import { Skeleton } from "@/components/ui/Skeleton";

const fetcher = (url: string) =>
  fetch(url, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function SourcesDashboard() {
  const { data, error, isLoading } = useSWR("/api/admin/sources", fetcher, {
    revalidateOnFocus: false,
  });

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        {(error as Error).message}
      </Card>
    );
  }

  const chartRows =
    data?.sources?.map((s: { source: string; count: number }) => ({
      source: s.source,
      count: s.count,
    })) ?? [];

  return (
    <div className="space-y-6">
      <Card padding="md" variant="accent">
        <CardEyebrow>Lead sourcing</CardEyebrow>
        <p className="mt-2 text-sm leading-relaxed">
          Today almost all discovery flows through <strong>Yellow Pages</strong> scraping. PACRA, LinkedIn,
          and Google Places hooks will populate new rows here automatically once Phase 8b/8c ships.
        </p>
      </Card>

      <BarChartCard
        title="Leads per source"
        description="Volume today · future multi-channel view"
        data={chartRows}
        categoryKey="source"
        valueKey="count"
        layout="vertical"
        loading={isLoading}
        height={Math.max(220, 80 + chartRows.length * 48)}
        showLabels
      />

      <Card padding="none" className="overflow-hidden">
        {isLoading ? (
          <div className="p-8">
            <Skeleton className="h-32 w-full" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-elevated border-b border-line text-left text-[11px] uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3">Avg score</th>
                <th className="px-4 py-3">Reply rate</th>
                <th className="px-4 py-3">Cost / lead</th>
              </tr>
            </thead>
            <tbody>
              {(data?.sources ?? []).map(
                (s: {
                  source: string;
                  count: number;
                  avgScore: number | null;
                  replyRate: number | null;
                  costPerLeadUsd: number | null;
                }) => (
                  <tr key={s.source} className="border-b border-line hover:bg-elevated/50">
                    <td className="px-4 py-3 font-medium">{s.source}</td>
                    <td className="px-4 py-3 tabular-nums">{s.count}</td>
                    <td className="px-4 py-3 tabular-nums">{s.avgScore ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.replyRate != null ? `${s.replyRate}%` : "—"}
                    </td>
                    <td className="px-4 py-3 text-muted tabular-nums">
                      {s.costPerLeadUsd != null ? `$${s.costPerLeadUsd}` : "—"}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
