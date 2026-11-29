"use client";

import useSWR from "swr";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, CheckCircle2, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PipelineHealthResponse } from "@/lib/pipeline-health";

class HealthError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`HTTP ${status}`);
  }
}

const fetcher = async (url: string): Promise<PipelineHealthResponse> => {
  const r = await fetch(url, { credentials: "include" });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new HealthError(r.status, body);
  return body as PipelineHealthResponse;
};

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function plural(n: number, one: string, many: string) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

function waitingSentence(n: number): string {
  if (n <= 0) return "";
  return `${plural(n, "lead is", "leads are")} waiting for your approval.`;
}

type Tone = "green" | "amber" | "red";

const TONES: Record<Tone, string> = {
  green:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  amber:
    "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  red: "border-red-500/40 bg-red-500/10 text-red-800 dark:text-red-300",
};

export function PipelineHealthBanner() {
  const reduceMotion = useReducedMotion();
  const { data, error, isLoading } = useSWR<PipelineHealthResponse, HealthError>(
    "/api/admin/health",
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 5 * 60_000 }
  );

  if (isLoading && !data) return null;

  let tone: Tone;
  let message: string;
  let hint: string | null = null;

  const unreachable =
    (error && error.status === 503) || data?.status === "db_unreachable";

  if (unreachable) {
    tone = "red";
    message = "Can't reach the database, so pipeline health is unknown.";
    hint = "The Supabase project may be paused.";
  } else if (error || !data) {
    tone = "amber";
    message = "Couldn't check pipeline health right now.";
    hint = error?.status === 401 ? "Try signing in again." : "It will retry automatically.";
  } else {
    const last = [data.lastEnrichedAt, data.lastSentAt]
      .filter((x): x is string => !!x)
      .sort()
      .pop() ?? null;
    const waiting = waitingSentence(data.awaitingApproval);
    const days = data.daysSinceActivity;

    if (data.status === "healthy") {
      tone = "green";
      message = `Pipeline healthy — last activity ${
        days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`
      }.${waiting ? ` ${waiting}` : ""}`;
    } else if (data.status === "stale") {
      tone = "amber";
      message = `Pipeline looks quiet — no leads enriched or sent in ${plural(
        days ?? 0,
        "day",
        "days"
      )} (last activity ${formatDate(last)}).${waiting ? ` ${waiting}` : ""}`;
    } else {
      tone = "red";
      message =
        days === null
          ? "Pipeline stopped — no leads have ever been enriched or sent."
          : `Pipeline stopped — no leads enriched or sent in ${plural(
              days,
              "day",
              "days"
            )} (last activity ${formatDate(last)}).`;
      if (waiting) message += ` ${waiting}`;
      hint = "Check the n8n enrichment and outreach workflows.";
    }
    if (data.pendingRecheck > 0 && tone !== "green") {
      hint = `${hint ? `${hint} ` : ""}${plural(
        data.pendingRecheck,
        "lead is",
        "leads are"
      )} pending re-check.`;
    }
  }

  const Icon = tone === "green" ? CheckCircle2 : tone === "amber" ? AlertTriangle : OctagonAlert;
  const compact = tone === "green";

  return (
    <motion.div
      role={tone === "green" ? "status" : "alert"}
      initial={reduceMotion ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.25 }}
      className={cn(
        "flex items-start gap-3 rounded-2xl border text-sm",
        compact ? "px-3 py-2" : "px-4 py-3",
        TONES[tone]
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className={cn(!compact && "font-medium")}>{message}</p>
        {hint && <p className="mt-0.5 text-xs opacity-80">{hint}</p>}
      </div>
    </motion.div>
  );
}
