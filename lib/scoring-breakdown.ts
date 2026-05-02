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
