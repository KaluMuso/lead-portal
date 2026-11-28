export type PipelineHealthStatus = "healthy" | "stale" | "stopped";

export interface PipelineHealthResponse {
  status: PipelineHealthStatus | "db_unreachable";
  lastEnrichedAt: string | null;
  lastSentAt: string | null;
  lastCreatedAt: string | null;
  lastRepliedAt: string | null;
  awaitingApproval: number;
  pendingRecheck: number;
  /** Whole days since the latest enrichment or send; null if never. */
  daysSinceActivity: number | null;
}

const DAY_MS = 86_400_000;

export function computeHealth(
  lastEnrichedAt: string | null,
  lastSentAt: string | null,
  now: number = Date.now()
): { status: PipelineHealthStatus; daysSinceActivity: number | null } {
  const times = [lastEnrichedAt, lastSentAt]
    .map((s) => (s ? new Date(s).getTime() : NaN))
    .filter((t) => Number.isFinite(t));
  if (times.length === 0) return { status: "stopped", daysSinceActivity: null };
  const days = Math.max(0, Math.floor((now - Math.max(...times)) / DAY_MS));
  const status: PipelineHealthStatus =
    days < 2 ? "healthy" : days <= 7 ? "stale" : "stopped";
  return { status, daysSinceActivity: days };
}
