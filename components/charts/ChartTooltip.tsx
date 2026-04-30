"use client";

import type { TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { cn } from "@/lib/utils";

type Payload = NonNullable<TooltipContentProps<ValueType, NameType>["payload"]>[number];

interface Props extends TooltipContentProps<ValueType, NameType> {
  formatValue?: (value: number, p: Payload) => string;
  formatLabel?: (label: string | number | undefined) => string;
  className?: string;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  formatValue,
  formatLabel,
  className,
}: Props) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div
      className={cn(
        "rounded-lg border border-line bg-surface text-ink shadow-elevated text-xs",
        "px-3 py-2 min-w-[140px]",
        className
      )}
    >
      {label !== undefined && (
        <div className="text-[11px] uppercase tracking-wider text-muted mb-1">
          {formatLabel ? formatLabel(label as string | number) : String(label)}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((p, i) => {
          const v = Number(p.value ?? 0);
          const fillProp = (p.payload as { fill?: string } | undefined)?.fill;
          return (
            <div key={i} className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full inline-block"
                style={{ background: p.color || fillProp }}
              />
              <span className="text-muted flex-1">{p.name}</span>
              <span className="font-medium tabular-nums">
                {formatValue ? formatValue(v, p) : v.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
