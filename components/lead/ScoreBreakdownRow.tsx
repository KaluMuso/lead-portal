"use client";

import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { scoreBreakdownDetail } from "@/lib/lead-score-copy";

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
            "w-full py-3 text-left space-y-2",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-convergeo-orange/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas rounded-md",
            /* desktop: mimic 3-column bar layout */
            "sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:space-y-0"
          )}
        >
          <div className="flex items-center justify-between gap-4 text-sm sm:w-[132px] sm:min-w-[132px] sm:justify-start">
            <span className="text-muted truncate">{label}</span>
            <div className="flex items-center gap-1 font-mono tabular-nums text-ink whitespace-nowrap sm:hidden">
              <span className="font-semibold">{value}</span>
              <span className="text-subtle">/</span>
              <span>{max}</span>
              <ChevronDown
                className="ml-1 h-4 w-4 shrink-0 text-subtle opacity-70 transition-transform group-data-[state=open]:rotate-180"
                aria-hidden
              />
            </div>
          </div>
          <div className="flex-1 min-w-0 h-2 bg-line rounded-full overflow-hidden sm:flex-[1_1_280px]">
            <div
              className="h-full rounded-full bg-convergeo-orange transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="hidden sm:flex items-center gap-2 font-mono tabular-nums text-ink whitespace-nowrap text-sm">
            <span className="font-semibold">{value}</span>
            <span className="text-subtle"> / {max}</span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-subtle opacity-70 transition-transform group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </div>
          <p className="text-[11px] text-subtle italic w-full sm:order-last sm:w-full basis-full pt-1">
            Click to see why
          </p>
        </button>
      </Collapsible.Trigger>
      <Collapsible.Content className="overflow-hidden">
        <div className="pb-4 text-sm text-muted leading-relaxed max-w-xl">{detail}</div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
