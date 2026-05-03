"use client";

import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { scoreBreakdownDetail } from "@/lib/lead-score-copy";
import { scoreColorBg } from "@/lib/scoring-breakdown";

export function ScoreBreakdownRow(props: {
  rowKey: string;
  label: string;
  value: number;
  max: number;
}) {
  const { rowKey, label, value, max } = props;
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const detail = scoreBreakdownDetail(rowKey, value, max);

  return (
    <Collapsible.Root className="group border-b border-line last:border-b-0">
      <Collapsible.Trigger asChild>
        <button
          type="button"
          className={cn(
            "w-full text-left",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-convergeo-orange/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-md"
          )}
        >
          <div className="grid grid-cols-[140px_1fr_auto] items-center gap-x-4 py-2 text-sm">
            <div className="text-muted truncate">{label}</div>
            <div className="h-2 bg-line rounded-full overflow-hidden min-w-0">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-700",
                  scoreColorBg(value, max)
                )}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="font-mono tabular-nums text-ink whitespace-nowrap inline-flex items-center gap-1">
              <span className="font-semibold">{value}</span>
              <span className="text-subtle"> / {max}</span>
              <ChevronDown
                className="ml-0.5 h-4 w-4 shrink-0 text-subtle opacity-70 transition-transform group-data-[state=open]:rotate-180"
                aria-hidden
              />
            </div>
          </div>
          <p className="text-[11px] text-subtle italic pt-0.5">Click to see why</p>
        </button>
      </Collapsible.Trigger>
      <Collapsible.Content className="overflow-hidden">
        <div className="pb-3 text-sm text-muted leading-relaxed max-w-xl">{detail}</div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
