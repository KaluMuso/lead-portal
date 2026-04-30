"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

interface RadialChartProps {
  /** Value 0..max */
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  color?: string;
  trackColor?: string;
  /** Title shown beneath the value (e.g. "/ 100"). */
  suffix?: string;
  /** Sub-label (e.g. "Above-average"). */
  caption?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Animated SVG radial progress ring. Self-contained — no Recharts dependency
 * to keep the prospect lead page light and pixel-precise.
 */
export function RadialChart({
  value,
  max = 100,
  size = 196,
  thickness = 14,
  color = "#cd5c34",
  trackColor,
  suffix = `/ ${max}`,
  caption,
  className,
  ariaLabel,
}: RadialChartProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px" });
  const reduce = useReducedMotion();
  const mounted = useMounted();

  const clampedTarget = Math.max(0, Math.min(value, max));

  // Animation state is *only* used for the rAF easing path. Initial values are
  // 0 on both server and the first client paint to guarantee identical HTML.
  const [animProgress, setAnimProgress] = useState(0);
  const [animDisplay, setAnimDisplay] = useState(0);

  useEffect(() => {
    if (!mounted || !inView || reduce) return;
    const start = performance.now();
    const duration = 1200;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress((clampedTarget / max) * eased);
      setAnimDisplay(Math.round(clampedTarget * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mounted, inView, clampedTarget, max, reduce]);

  // For reduced-motion users we snap to the final value at *render* time once
  // mounted — no setState in effect, no hydration divergence (server still
  // renders the 0 state because `mounted` is false during SSR + first paint).
  const showFinal = mounted && reduce;
  const progress = showFinal ? clampedTarget / max : animProgress;
  const display = showFinal ? clampedTarget : animDisplay;

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  return (
    <div
      ref={ref}
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={ariaLabel || `Score ${clampedTarget} of ${max}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <defs>
          <linearGradient id="radial-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity={1} />
            <stop offset="100%" stopColor={color} stopOpacity={0.7} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor || "rgb(var(--border-subtle))"}
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#radial-grad)"
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: reduce ? "none" : "stroke-dashoffset 60ms linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-baseline gap-1">
          <span className="text-[44px] sm:text-5xl font-semibold tabular-nums tracking-tight leading-none">
            {display}
          </span>
          <span className="text-sm text-muted">{suffix}</span>
        </div>
        {caption && (
          <div className="mt-1 text-xs uppercase tracking-wider text-muted">{caption}</div>
        )}
      </div>
    </div>
  );
}
