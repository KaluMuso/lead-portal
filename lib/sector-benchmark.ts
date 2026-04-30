import { humanize } from "@/lib/utils";

export type SectorBenchmarkPresentation = {
  headline: string;
  supportingLine: string | null;
  variant: "top" | "below";
};

/**
 * Build copy for SectorBenchmark badge. Requires ≥3 peers (caller must enforce).
 */
export function buildSectorBenchmarkCopy(
  sector: string,
  leadScore: number,
  peerScores: number[]
): SectorBenchmarkPresentation {
  const peerCount = peerScores.length;
  const sorted = [...peerScores].sort((a, b) => a - b);
  const sectorMedian = sorted[Math.floor(sorted.length / 2)];
  const sectorLabel = humanize(sector);
  const strictlyBelow = peerScores.filter((s) => s < leadScore).length;
  const pctStrictlyBelow = peerCount ? (strictlyBelow / peerCount) * 100 : 0;
  const topApprox = Math.max(1, Math.min(99, Math.round(100 - pctStrictlyBelow)));

  const belowMedian = leadScore < sectorMedian;

  if (belowMedian) {
    return {
      headline: `Below sector median (${sectorMedian}/100)`,
      supportingLine:
        peerCount > 0
          ? `Across ${peerCount} other ${sectorLabel.toLowerCase()} businesses we track.`
          : null,
      variant: "below",
    };
  }

  return {
    headline: `Top ${topApprox}% in ${sectorLabel}`,
    supportingLine:
      peerCount > 0
        ? `Compared with ${peerCount} peers in ${sectorLabel.toLowerCase()}.`
        : null,
    variant: "top",
  };
}
