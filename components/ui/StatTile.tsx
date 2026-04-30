"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { m, useInView, useMotionValue, useReducedMotion, useTransform, animate } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Card, CardTitle } from "./Card";
import { Sparkline } from "@/components/charts/Sparkline";

export interface StatTileProps {
  label: string;
  value: number | string;
  /** Optional suffix (e.g. "%"). Animation only runs for numeric values. */
  suffix?: string;
  /** % change vs previous period. Positive = up. */
  delta?: number | null;
  /** Override delta direction interpretation: when true, "down" is good (e.g. cost). */
  invertDelta?: boolean;
  /** Sparkline series (last N data points). */
  series?: number[];
  hint?: string;
  icon?: ReactNode;
  className?: string;
  loading?: boolean;
}

function AnimatedNumber({
  value,
  suffix = "",
  duration = 1.0,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const rounded = useTransform(mv, (v) => `${Math.round(v).toLocaleString()}${suffix}`);
  // Lazy initialiser pre-fills the final string for reduced-motion users.
  const [text, setText] = useState(
    () => `${Math.round(reduce ? value : 0).toLocaleString()}${suffix}`
  );

  useEffect(() => {
    const unsub = rounded.on("change", (v) => setText(v));
    return unsub;
  }, [rounded]);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return controls.stop;
  }, [inView, value, duration, mv, reduce]);

  return <span ref={ref}>{text}</span>;
}

export function StatTile({
  label,
  value,
  suffix,
  delta,
  invertDelta,
  series,
  hint,
  icon,
  className,
  loading,
}: StatTileProps) {
  const numeric = typeof value === "number";
  const goingUp = (delta ?? 0) > 0;
  const goingDown = (delta ?? 0) < 0;
  const positive = invertDelta ? goingDown : goingUp;
  const negative = invertDelta ? goingUp : goingDown;

  return (
    <Card variant="default" padding="md" className={cn("relative overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-4">
        <CardTitle>{label}</CardTitle>
        {icon && <div className="text-muted">{icon}</div>}
      </div>

      {loading ? (
        <div className="mt-3 h-8 w-24 skeleton-shimmer rounded-md" aria-hidden />
      ) : (
        <m.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="mt-2 text-3xl font-semibold tracking-tight tabular-nums"
        >
          {numeric ? <AnimatedNumber value={value as number} suffix={suffix} /> : <>{value}{suffix}</>}
        </m.div>
      )}

      <div className="mt-2 flex items-center gap-3 text-xs">
        {typeof delta === "number" && !loading && (
          <span
            className={cn(
              "inline-flex items-center gap-1 font-medium",
              positive && "text-emerald-600 dark:text-emerald-400",
              negative && "text-red-600 dark:text-red-400",
              !positive && !negative && "text-muted"
            )}
            aria-label={`Change: ${delta}%`}
          >
            {goingUp ? <ArrowUpRight className="h-3 w-3" /> : goingDown ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
        {hint && <span className="text-muted">{hint}</span>}
      </div>

      {series && series.length > 1 && !loading && (
        <div className="mt-3 -mx-1">
          <Sparkline data={series} height={36} />
        </div>
      )}
    </Card>
  );
}
