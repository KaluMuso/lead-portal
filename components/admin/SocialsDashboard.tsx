"use client";

import useSWR from "swr";
import Link from "next/link";
import { Share2 } from "lucide-react";
import { StatTile } from "@/components/ui/StatTile";
import { StackedBarChartCard } from "@/components/charts/StackedBarChartCard";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { humanize } from "@/lib/utils";

const fetcher = (url: string) =>
  fetch(url, { credentials: "include" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export function SocialsDashboard() {
  const { data, error, isLoading } = useSWR("/api/admin/socials", fetcher, {
    revalidateOnFocus: false,
  });

  const k = data?.kpis;

  if (error) {
    return (
      <Card padding="lg" className="text-sm text-red-600 dark:text-red-400">
        {String((error as Error).message)}
      </Card>
    );
  }

  const sectorData =
    data?.sectorSocial?.map(
      (s: { sector: string; fb: number; li: number; ig: number; wa: number }) => ({
        sector: humanize(s.sector),
        facebook: s.fb,
        linkedin: s.li,
        instagram: s.ig,
        whatsapp_ch: s.wa,
      })
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Facebook coverage"
          value={isLoading ? "—" : `${k?.pct_fb ?? 0}%`}
          loading={isLoading}
          icon={<Share2 className="h-4 w-4" />}
          hint="of active leads"
        />
        <StatTile
          label="LinkedIn coverage"
          value={isLoading ? "—" : `${k?.pct_li ?? 0}%`}
          loading={isLoading}
          icon={<Share2 className="h-4 w-4" />}
        />
        <StatTile
          label="Instagram coverage"
          value={isLoading ? "—" : `${k?.pct_ig ?? 0}%`}
          loading={isLoading}
          icon={<Share2 className="h-4 w-4" />}
        />
        <StatTile
          label="WhatsApp on file"
          value={isLoading ? "—" : `${k?.pct_wa ?? 0}%`}
          loading={isLoading}
          icon={<Share2 className="h-4 w-4" />}
        />
      </div>

      <StackedBarChartCard
        title="Social coverage by sector"
        description="Stacked presence counts · top sectors by volume"
        data={sectorData}
        categoryKey="sector"
        loading={isLoading}
        height={300}
        series={[
          { key: "facebook", label: "Facebook", color: "#1877f2" },
          { key: "linkedin", label: "LinkedIn", color: "#0a66c2" },
          { key: "instagram", label: "Instagram", color: "#e4405f" },
          { key: "whatsapp_ch", label: "WhatsApp", color: "#25d366" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card padding="md">
          <CardEyebrow>Recent enrichment finds</CardEyebrow>
          <p className="text-xs text-muted mt-1 mb-4">
            Sonar / enrichment surfaced social URLs this week (sample).
          </p>
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ul className="space-y-2 text-sm">
              {(data?.recentFinds ?? []).map(
                (r: { id: number; name: string; facebook: string | null; linkedin: string | null }) => (
                  <li key={r.id} className="flex flex-col gap-1 border-b border-line/80 pb-2 last:border-0">
                    <span className="font-medium text-ink">{r.name}</span>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-convergeo-orange">
                      {r.facebook && (
                        <a href={r.facebook} target="_blank" rel="noreferrer" className="hover:underline">
                          Facebook
                        </a>
                      )}
                      {r.linkedin && (
                        <a href={r.linkedin} target="_blank" rel="noreferrer" className="hover:underline">
                          LinkedIn
                        </a>
                      )}
                      {!r.facebook && !r.linkedin && (
                        <span className="text-muted">No new URLs</span>
                      )}
                    </div>
                  </li>
                )
              )}
            </ul>
          )}
        </Card>

        <Card padding="md">
          <CardEyebrow>Social gap leaderboard</CardEyebrow>
          <p className="text-xs text-muted mt-1 mb-4">
            High digital_score but missing Facebook or LinkedIn — upsell Convergeo social setup.
          </p>
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ul className="space-y-2 text-sm">
              {(data?.gapLeaders ?? []).map(
                (r: { id: number; name: string; digital_score: number; missing: string[] }) => (
                  <li
                    key={r.id}
                    className="flex justify-between gap-2 border-b border-line/80 pb-2 last:border-0"
                  >
                    <Link href={`/admin/leads`} className="text-convergeo-orange hover:underline">
                      {r.name}
                    </Link>
                    <span className="text-xs text-muted tabular-nums">
                      score {r.digital_score} · missing {r.missing.join(", ")}
                    </span>
                  </li>
                )
              )}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
