"use client";

import useSWR from "swr";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { BarChartCard } from "@/components/charts/BarChartCard";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { LeadDetailSheet } from "@/components/admin/LeadDetailSheet";
import { humanize } from "@/lib/utils";
import { useState } from "react";

const fetcher = (url: string) =>
  fetch(url, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function SectorsDashboard() {
  const { data, error, isLoading } = useSWR("/api/admin/sector-stats", fetcher, {
    revalidateOnFocus: false,
  });
  const [leadId, setLeadId] = useState<number | null>(null);

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        {(error as Error).message}
      </Card>
    );
  }

  const sectors = data?.sectors ?? [];

  return (
    <div className="space-y-6">
      <BarChartCard
        title="Sector volume"
        description="Lead count by sector"
        data={sectors.map((s: { sector: string }) => ({
          ...s,
          sectorLabel: humanize(s.sector),
        }))}
        categoryKey="sectorLabel"
        valueKey="count"
        layout="horizontal"
        loading={isLoading}
        height={Math.min(520, 120 + sectors.length * 28)}
        showLabels
        rainbow
      />

      <Card padding="none" className="overflow-hidden overflow-x-auto">
        {isLoading ? (
          <div className="p-8">
            <Skeleton className="h-48 w-full" />
          </div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead className="bg-elevated border-b border-line text-left text-[11px] uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Sector</th>
                <th className="px-4 py-3">Count</th>
                <th className="px-4 py-3">Avg score</th>
                <th className="px-4 py-3">Median</th>
                <th className="px-4 py-3">Reply rate</th>
                <th className="px-4 py-3">Top triggers</th>
                <th className="px-4 py-3">Samples</th>
              </tr>
            </thead>
            <tbody>
              {sectors.map(
                (s: {
                  sector: string;
                  count: number;
                  avgScore: number | null;
                  medianScore: number;
                  replyRate: number | null;
                  topTriggers: Array<{ trigger: string; count: number }>;
                  sampleIds: number[];
                }) => (
                  <tr key={s.sector} className="border-b border-line align-top">
                    <td className="px-4 py-3 font-medium">{humanize(s.sector)}</td>
                    <td className="px-4 py-3 tabular-nums">{s.count}</td>
                    <td className="px-4 py-3 tabular-nums">{s.avgScore ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{s.medianScore}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.replyRate != null ? `${s.replyRate}%` : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted max-w-[240px]">
                      {s.topTriggers?.map((t) => (
                        <div key={t.trigger} className="line-clamp-2 mb-1">
                          {t.trigger}{" "}
                          <span className="text-subtle tabular-nums">×{t.count}</span>
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.sampleIds?.map((id) => (
                          <Button
                            key={id}
                            size="sm"
                            variant="secondary"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => setLeadId(id)}
                          >
                            #{id}
                          </Button>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        )}
      </Card>

      <LeadDetailSheet leadId={leadId} open={leadId !== null} onClose={() => setLeadId(null)} />
    </div>
  );
}
