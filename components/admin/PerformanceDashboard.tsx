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

export function PerformanceDashboard() {
  const { data, error, isLoading } = useSWR("/api/admin/performance", fetcher, {
    revalidateOnFocus: false,
  });

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        {(error as Error).message}
      </Card>
    );
  }

  const email = data?.email ?? { sent: 0, replies: 0, replyRate: 0 };
  const wa = data?.whatsapp ?? { sent: 0, replies: 0, replyRate: 0 };

  const hourData =
    data?.byHour?.map((h: { hour: number; replies: number }) => ({
      hour: `${h.hour}:00`,
      replies: h.replies,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card padding="lg">
          <CardEyebrow>Email performance</CardEyebrow>
          {isLoading ? (
            <Skeleton className="h-24 mt-4" />
          ) : (
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div>
                <dt className="text-xs text-muted">Sent</dt>
                <dd className="text-2xl font-semibold tabular-nums">{email.sent}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Replies</dt>
                <dd className="text-2xl font-semibold tabular-nums">{email.replies}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Reply rate</dt>
                <dd className="text-2xl font-semibold tabular-nums">{email.replyRate}%</dd>
              </div>
            </dl>
          )}
        </Card>
        <Card padding="lg">
          <CardEyebrow>WhatsApp performance</CardEyebrow>
          {isLoading ? (
            <Skeleton className="h-24 mt-4" />
          ) : (
            <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div>
                <dt className="text-xs text-muted">Sent</dt>
                <dd className="text-2xl font-semibold tabular-nums">{wa.sent}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Replies</dt>
                <dd className="text-2xl font-semibold tabular-nums">{wa.replies}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Reply rate</dt>
                <dd className="text-2xl font-semibold tabular-nums">{wa.replyRate}%</dd>
              </div>
            </dl>
          )}
        </Card>
      </div>

      <Card padding="md">
        <CardEyebrow>A/B prompt versions (Phase 10)</CardEyebrow>
        <p className="text-xs text-muted mt-1 mb-4">
          From <code className="text-[10px] px-1 rounded bg-elevated border border-line">prompt_version</code>{" "}
          when present · view <code className="text-[10px] px-1 rounded bg-elevated border border-line">v_ab_test_reply_rates</code> when deployed
        </p>
        {isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          <div className="overflow-x-auto text-sm">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs text-muted border-b border-line">
                  <th className="py-2 pr-4">Prompt</th>
                  <th className="py-2 pr-4">Sent</th>
                  <th className="py-2">Reply rate</th>
                </tr>
              </thead>
              <tbody>
                {(data?.byPrompt ?? []).map(
                  (p: { prompt_version: string; sent: number; replyRate: number }) => (
                    <tr key={p.prompt_version} className="border-b border-line/60">
                      <td className="py-2 font-mono text-xs">{p.prompt_version}</td>
                      <td className="py-2 tabular-nums">{p.sent}</td>
                      <td className="py-2 tabular-nums">{p.replyRate}%</td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
            {(data?.abTest ?? []).length > 0 && (
              <pre className="mt-4 text-[10px] overflow-x-auto p-3 rounded-lg bg-elevated border border-line">
                {JSON.stringify(data.abTest, null, 2)}
              </pre>
            )}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BarChartCard
          title="Replies by hour of day"
          description="Hour bucket from replied_at (local server TZ)"
          data={hourData}
          categoryKey="hour"
          valueKey="replies"
          layout="vertical"
          loading={isLoading}
          height={260}
          showLabels
        />
        <BarChartCard
          title="Reply rate by sector"
          description="Among leads with sent_at"
          data={data?.bySector ?? []}
          categoryKey="sector"
          valueKey="replyRate"
          layout="horizontal"
          loading={isLoading}
          height={260}
          showLabels
          formatCategory={(c) => humanize(c)}
          formatValue={(v) => `${v}%`}
        />
      </div>

      <BarChartCard
        title="Reply rate by digital_score band"
        description="Enterprise (70+) vs mid vs entry bands"
        data={data?.byScoreBand ?? []}
        categoryKey="band"
        valueKey="replyRate"
        layout="vertical"
        loading={isLoading}
        height={220}
        showLabels
        formatValue={(v) => `${v}%`}
      />
    </div>
  );
}
