"use client";

import useSWR from "swr";
import { Activity, Inbox, MailCheck, Reply } from "lucide-react";
import { StatTile } from "@/components/ui/StatTile";
import { AreaChartCard } from "@/components/charts/AreaChartCard";
import { BarChartCard } from "@/components/charts/BarChartCard";
import { PieChartCard } from "@/components/charts/PieChartCard";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { Skeleton, SkeletonStack } from "@/components/ui/Skeleton";
import { humanize } from "@/lib/utils";
import { colorForStatus } from "@/lib/chart-colors";
import type { AnalyticsResponse } from "@/lib/admin-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export function OverviewTab() {
  const { data, error, isLoading } = useSWR<AnalyticsResponse>(
    "/api/admin/analytics",
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 60_000 }
  );

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        Couldn&apos;t load analytics: {String(error.message ?? error)}.
      </Card>
    );
  }

  const k = data?.kpis;
  const funnelData = data?.funnel.map((f) => ({
    ...f,
    label: humanize(f.status),
  })) ?? [];
  const verificationData = data?.verification.map((v) => ({
    name: v.status,
    value: v.count,
    color: colorForStatus(v.status),
  })) ?? [];
  const totalVerified = verificationData.reduce((a, b) => a + b.value, 0);

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Total leads"
          value={k?.total ?? 0}
          series={k?.createdSpark}
          loading={isLoading}
          icon={<Inbox className="h-4 w-4" />}
          hint="14d activity"
        />
        <StatTile
          label="Awaiting approval"
          value={k?.awaiting ?? 0}
          loading={isLoading}
          icon={<Activity className="h-4 w-4" />}
          hint={k?.awaiting && k.awaiting > 0 ? "Review queue" : "All caught up"}
        />
        <StatTile
          label="Sent (7d)"
          value={k?.sent7d ?? 0}
          delta={k?.sentDelta ?? null}
          series={k?.sentSpark}
          loading={isLoading}
          icon={<MailCheck className="h-4 w-4" />}
        />
        <StatTile
          label="Reply rate"
          value={k?.replyRate ?? 0}
          suffix="%"
          loading={isLoading}
          icon={<Reply className="h-4 w-4" />}
          hint="of sent emails"
        />
      </div>

      {/* Funnel + verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BarChartCard
          title="Pipeline funnel"
          description="Leads by current pipeline status"
          data={funnelData}
          categoryKey="status"
          valueKey="count"
          loading={isLoading}
          rainbow={false}
          showLabels
          formatCategory={(c) => humanize(c)}
        />
        <PieChartCard
          title="Email verification"
          description="Distribution of verification outcomes"
          data={verificationData}
          loading={isLoading}
          centerLabel="Verified"
          centerValue={String(totalVerified)}
        />
      </div>

      {/* Daily enrichment */}
      <AreaChartCard
        title="Daily enrichment volume"
        description="Leads enriched per day · last 30 days"
        data={data?.daily ?? []}
        xKey="date"
        yKey="count"
        yLabel="leads"
        loading={isLoading}
        formatLabel={(l) =>
          l
            ? new Date(String(l)).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })
            : ""
        }
      />

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <>
            <Card padding="md">
              <CardEyebrow>Top sectors</CardEyebrow>
              <SkeletonStack className="mt-4" rows={6} />
            </Card>
            <Card padding="md">
              <CardEyebrow>City distribution</CardEyebrow>
              <SkeletonStack className="mt-4" rows={6} />
            </Card>
            <Card padding="md">
              <CardEyebrow>Score distribution</CardEyebrow>
              <Skeleton className="mt-4 h-40 w-full" />
            </Card>
          </>
        ) : (
          <>
            <BarChartCard
              title="Top sectors"
              description="Lead count by sector"
              data={data?.sectors ?? []}
              categoryKey="sector"
              valueKey="count"
              layout="horizontal"
              rainbow
              height={260}
              showLabels
              formatCategory={(c) => humanize(c)}
            />
            <BarChartCard
              title="City distribution"
              description="Top 10 cities (Zambia)"
              data={data?.cities ?? []}
              categoryKey="city"
              valueKey="count"
              layout="horizontal"
              rainbow
              height={260}
              showLabels
            />
            <BarChartCard
              title="Digital score distribution"
              description="Histogram of digital readiness scores"
              data={data?.scoreDistribution ?? []}
              categoryKey="bucket"
              valueKey="count"
              layout="vertical"
              showLabels
              height={260}
            />
          </>
        )}
      </div>
    </div>
  );
}
