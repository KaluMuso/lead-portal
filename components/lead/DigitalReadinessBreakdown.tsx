"use client";

import { RadialChart } from "@/components/charts/RadialChart";
import { humanize } from "@/lib/utils";
import {
  buildScoreBreakdownRows,
  parseScoringBreakdown,
  scoreColorHex,
} from "@/lib/scoring-breakdown";
import type { SectorBenchmarkPresentation } from "@/lib/sector-benchmark";
import type { Lead } from "@/lib/supabase";
import { ScoreBreakdownRow } from "./ScoreBreakdownRow";
import { SectorBenchmarkBadge } from "./SectorBenchmarkBadge";

export function DigitalReadinessBreakdown({
  lead,
  sectorBenchmark,
}: {
  lead: Lead;
  sectorBenchmark: SectorBenchmarkPresentation | null;
}) {
  const breakdown = parseScoringBreakdown(lead.scoring_breakdown);
  const score = typeof lead.digital_score === "number" ? lead.digital_score : 0;
  const maturity = humanize(lead.digital_maturity || "");
  const breakdownRows = buildScoreBreakdownRows(breakdown);

  return (
    <div className="mt-4 flex flex-col gap-8">
      <div className="flex flex-col sm:flex-row flex-wrap gap-8 sm:gap-10 items-start sm:items-center">
        <div className="flex items-center justify-center sm:justify-start shrink-0">
          <RadialChart
            value={score}
            max={100}
            size={184}
            thickness={14}
            color={scoreColorHex(score, 100)}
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
  );
}
