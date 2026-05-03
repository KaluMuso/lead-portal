import type { Lead } from "@/lib/supabase";

export const SCORE_BREAKDOWN_ROWS = [
  { rowKey: "website", label: "Website", max: 30 },
  { rowKey: "social", label: "Social", max: 20 },
  { rowKey: "lead_capture", label: "Lead capture", max: 20 },
  { rowKey: "payments", label: "Payments", max: 20 },
  { rowKey: "local_signal", label: "Local signal", max: 10 },
] as const;

export function parseScoringBreakdown(raw: Lead["scoring_breakdown"]): Record<string, number> {
  try {
    if (typeof raw === "string") {
      return JSON.parse(raw) as Record<string, number>;
    }
    if (raw && typeof raw === "object") {
      return raw as Record<string, number>;
    }
  } catch {
    /* ignore */
  }
  return {};
}

export function buildScoreBreakdownRows(breakdown: Record<string, number>) {
  return SCORE_BREAKDOWN_ROWS.map((row) => ({
    rowKey: row.rowKey,
    label: row.label,
    value: Number(breakdown[row.rowKey] ?? 0),
    max: row.max,
  }));
}

/** Tailwind background class for a score band — red <30, orange <60, green <85, blue 85+. */
export function scoreColorBg(value: number, max: number): string {
  const pct = max ? (value / max) * 100 : 0;
  if (pct < 30) return "bg-convergeo-red";
  if (pct < 60) return "bg-convergeo-orange";
  if (pct < 85) return "bg-convergeo-green";
  return "bg-convergeo-blue";
}

/** Hex color for a score band — same thresholds as `scoreColorBg`. */
export function scoreColorHex(value: number, max: number): string {
  const pct = max ? (value / max) * 100 : 0;
  if (pct < 30) return "#B73326"; // convergeo-red
  if (pct < 60) return "#cd5c34"; // convergeo-orange
  if (pct < 85) return "#2C9A4F"; // convergeo-green
  return "#2C5BD0"; // convergeo-blue
}
