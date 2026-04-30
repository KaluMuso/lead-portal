"use client";

import { m } from "framer-motion";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { RadialChart } from "@/components/charts/RadialChart";
import { staggerItem } from "@/lib/motion";
import { humanize } from "@/lib/utils";
import type { SectorBenchmarkPresentation } from "@/lib/sector-benchmark";
import type { Lead } from "@/lib/supabase";
import { ScoreBreakdownRow } from "./ScoreBreakdownRow";
import { SectorBenchmarkBadge } from "./SectorBenchmarkBadge";

export function DigitalReadinessCard({
  lead,
  sectorBenchmark,
}: {
  lead: Lead;
  sectorBenchmark: SectorBenchmarkPresentation | null;
}) {
  let breakdown: Record<string, number> = {};
  try {
    if (typeof lead.scoring_breakdown === "string") {
      breakdown = JSON.parse(lead.scoring_breakdown);
    } else if (lead.scoring_breakdown && typeof lead.scoring_breakdown === "object") {
      breakdown = lead.scoring_breakdown as Record<string, number>;
    }
  } catch {
    breakdown = {};
  }

  const score = typeof lead.digital_score === "number" ? lead.digital_score : 0;
  const maturity = humanize(lead.digital_maturity || "");

  const breakdownRows = [
    { rowKey: "website", label: "Website", value: Number(breakdown?.website || 0), max: 30 },
    { rowKey: "social", label: "Social", value: Number(breakdown?.social || 0), max: 20 },
    {
      rowKey: "lead_capture",
      label: "Lead capture",
      value: Number(breakdown?.lead_capture || 0),
      max: 20,
    },
    { rowKey: "payments", label: "Payments", value: Number(breakdown?.payments || 0), max: 20 },
    {
      rowKey: "local_signal",
      label: "Local signal",
      value: Number(breakdown?.local_signal || 0),
      max: 10,
    },
  ] as const;

  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Digital readiness</CardEyebrow>

        <div className="mt-4 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row flex-wrap gap-8 sm:gap-10 items-start sm:items-center">
            <div className="flex items-center justify-center sm:justify-start shrink-0">
              <RadialChart
                value={score}
                max={100}
                size={184}
                thickness={14}
                caption={maturity || "Score"}
                ariaLabel={`Digital readiness score ${score} out of 100${maturity ? `, ${maturity}` : ""}`}
              />
            </div>
            {sectorBenchmark ? (
              <SectorBenchmarkBadge
                headline={sectorBenchmark.headline}
                supportingLine={sectorBenchmark.supportingLine}
                variant={sectorBenchmark.variant}
              />
            ) : null}
          </div>

          <div className="w-full flex flex-col min-w-0">
            {breakdownRows.map((row) => (
              <ScoreBreakdownRow key={row.rowKey} {...row} />
            ))}
          </div>
        </div>
      </Card>
    </m.section>
  );
}
