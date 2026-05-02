/**
 * Chart palette — series colors are theme-stable (do not change between light & dark)
 * so that graph identity is preserved on theme switch. Backgrounds and grid lines
 * are pulled from CSS variables defined in globals.css.
 */
export const seriesPalette = [
  "#cd5c34", // convergeo orange
  "#3b82f6", // blue
  "#10b981", // green
  "#8b5cf6", // purple
  "#ef4444", // red
  "#f59e0b", // amber
  "#0ea5e9", // sky
  "#14b8a6", // teal
] as const;

export const statusPalette: Record<string, string> = {
  // pipeline status
  new: "#94a3b8",
  awaiting_approval: "#f59e0b",
  approved: "#3b82f6",
  sent: "#10b981",
  replied: "#8b5cf6",
  meeting_booked: "#cd5c34",
  skipped: "#94a3b8",
  // verification
  valid: "#10b981",
  unknown_zm_review: "#3b82f6",
  risky_review: "#f59e0b",
  invalid: "#ef4444",
  no_email: "#94a3b8",
  qev_error: "#f97316",
  unsubscribed: "#64748b",
};

export function colorForIndex(i: number): string {
  return seriesPalette[i % seriesPalette.length];
}

export function colorForStatus(status: string | null | undefined): string {
  if (!status) return seriesPalette[5];
  return statusPalette[status] ?? seriesPalette[5];
}

/** Read a CSS custom property at runtime (for chart axis/grid colors). */
export function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return v?.trim() || fallback;
}
