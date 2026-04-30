"use client";

import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectorBenchmarkBadgeProps {
  headline: string;
  supportingLine: string | null;
  variant: "top" | "below";
}

export function SectorBenchmarkBadge({
  headline,
  supportingLine,
  variant,
}: SectorBenchmarkBadgeProps) {
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-sm shrink-0 max-w-[min(100%,20rem)]",
        variant === "top"
          ? "border-emerald-500/30 bg-emerald-500/[0.07] dark:bg-emerald-500/10"
          : "border-amber-500/35 bg-amber-500/[0.08] dark:bg-amber-500/12"
      )}
    >
      <div className="pt-0.5 shrink-0">
        {variant === "top" ? (
          <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
        ) : (
          <TrendingDown className="h-5 w-5 text-amber-600 dark:text-amber-300" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-ink leading-snug">{headline}</p>
        {supportingLine ? (
          <p className="mt-1 text-xs text-muted leading-relaxed">{supportingLine}</p>
        ) : null}
      </div>
    </div>
  );
}
