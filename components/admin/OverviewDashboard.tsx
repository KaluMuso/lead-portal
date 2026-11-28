"use client";

import useSWR from "swr";
import {
  Activity,
  CalendarClock,
  Inbox,
  MailCheck,
  MessageCircleReply,
  Percent,
} from "lucide-react";
import { StatTile } from "@/components/ui/StatTile";
import { BarChartCard } from "@/components/charts/BarChartCard";
import { StackedBarChartCard } from "@/components/charts/StackedBarChartCard";
import { PieChartCard } from "@/components/charts/PieChartCard";
import { PipelineHealthBanner } from "@/components/admin/PipelineHealthBanner";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { SkeletonStack } from "@/components/ui/Skeleton";
import { humanize, timeAgo } from "@/lib/utils";
import { colorForStatus } from "@/lib/chart-colors";
import type { AnalyticsResponse } from "@/lib/admin-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export function OverviewDashboard() {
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
  const verificationData =
    data?.verification.map((v) => ({
      name: v.status,
      value: v.count,
      color: colorForStatus(v.status),
    })) ?? [];
  const totalVerified = verificationData.reduce((a, b) => a + b.value, 0);

  const pipelinePie =
    data?.pipelineDonut?.map((p) => ({
      name: humanize(p.status),
      value: p.count,
      color: colorForStatus(p.status),
    })) ?? [];
  const pipelineTotal = pipelinePie.reduce((a, b) => a + b.value, 0);

  const totalLeads = k?.totalLeads ?? k?.total ?? 0;
  const awaiting = k?.awaitingApproval ?? k?.awaiting ?? 0;
  const sentStrict = k?.sentStrict ?? k?.sent ?? 0;

  return (
    <div className="space-y-5">
      <PipelineHealthBanner />

      {/* KPI row — six */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatTile
          label="Total leads"
          value={totalLeads}
          loading={isLoading}
          icon={<Inbox className="h-4 w-4" />}
          hint="company_cold_leads"
        />
        <StatTile
          label="Awaiting approval"
          value={awaiting}
          loading={isLoading}
          icon={<Activity className="h-4 w-4" />}
          hint={awaiting > 0 ? "Review queue" : "All caught up"}
        />
        <StatTile
          label="Sent"
          value={sentStrict}
          loading={isLoading}
          icon={<MailCheck className="h-4 w-4" />}
          hint="pipeline_status = sent"
        />
        <StatTile
          label="Replied"
          value={k?.replied ?? 0}
          loading={isLoading}
          icon={<MessageCircleReply className="h-4 w-4" />}
          hint="replied_at or status"
        />
        <StatTile
          label="Meetings booked"
          value={k?.meetingsBooked ?? 0}
          loading={isLoading}
          icon={<CalendarClock className="h-4 w-4" />}
          hint="meeting_booked_at or status"
        />
        <StatTile
          label="Reply rate"
          value={k?.replyRate ?? 0}
          suffix="%"
          loading={isLoading}
          icon={<Percent className="h-4 w-4" />}
          hint="replies ÷ outreach sent"
        />
      </div>

      {/* Trend charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <BarChartCard
          title="Leads enriched per day"
          description="Last 30 days · bar"
          data={data?.daily ?? []}
          categoryKey="date"
          valueKey="count"
          layout="vertical"
          loading={isLoading}
          height={260}
          showLabels
          minTickGap={24}
          formatCategory={(d) =>
            new Date(String(d)).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })
          }
        />
        <StackedBarChartCard
          title="Send velocity"
          description="Email vs WhatsApp (WhatsApp when whatsapp_body present on send)"
          data={data?.sendVelocity ?? []}
          categoryKey="date"
          loading={isLoading}
          height={260}
          formatCategory={(d) =>
            new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" })
          }
          series={[
            { key: "email", label: "Email", color: "#cd5c34" },
            { key: "whatsapp", label: "WhatsApp", color: "#64748b" },
          ]}
        />
        <BarChartCard
          title="Score distribution"
          description="Histogram of digital_score · all leads"
          data={data?.scoreHistogramDetailed ?? data?.scoreDistribution ?? []}
          categoryKey="bucket"
          valueKey="count"
          layout="vertical"
          loading={isLoading}
          height={260}
          showLabels
        />
      </div>

      {/* Breakdown row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <PieChartCard
          title="Email verification status"
          description="Valid · invalid · no_email · unknown_zm_review · qev_error"
          data={verificationData}
          loading={isLoading}
          centerLabel="Total"
          centerValue={String(totalVerified)}
        />
        <BarChartCard
          title="Top 5 sectors by avg digital score"
          description="Mean score · sectors with at least one scored lead"
          data={data?.topSectorsByAvgScore ?? []}
          categoryKey="sector"
          valueKey="avgScore"
          layout="horizontal"
          rainbow
          height={260}
          showLabels
          loading={isLoading}
          formatCategory={(c) => humanize(c)}
          formatValue={(v) => `${v}`}
        />
        <PieChartCard
          title="Pipeline status"
          description="Awaiting · sent · skipped · replied · meeting · unsubscribed"
          data={pipelinePie}
          loading={isLoading}
          donut
          centerLabel="Pipeline"
          centerValue={String(pipelineTotal)}
        />
      </div>

      {/* Activity */}
      <Card padding="md">
        <CardEyebrow>Recent activity</CardEyebrow>
        <p className="mt-1 text-xs text-muted mb-4">
          Last 10 updates by <code className="text-[10px] px-1 rounded bg-elevated border border-line">updated_at</code>{" "}
          (fallback enriched / created)
        </p>
        {isLoading ? (
          <SkeletonStack className="mt-2" rows={6} />
        ) : (
          <ul className="space-y-3 text-sm">
            {(data?.recentActivity ?? []).length === 0 ? (
              <li className="text-muted">No activity rows yet.</li>
            ) : (
              (data?.recentActivity ?? []).map((ev) => (
                <li
                  key={`${ev.id}-${ev.at}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/80 pb-3 last:border-0 last:pb-0"
                >
                  <span className="text-ink">{ev.label}</span>
                  <time className="text-xs text-muted tabular-nums shrink-0" dateTime={ev.at}>
                    {timeAgo(ev.at)}
                  </time>
                </li>
              ))
            )}
          </ul>
        )}
      </Card>
    </div>
  );
}
