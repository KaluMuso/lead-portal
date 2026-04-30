"use client";

import { m, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { RadialChart } from "@/components/charts/RadialChart";
import { staggerItem } from "@/lib/motion";
import { humanize } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";
import type { Lead } from "@/lib/supabase";

function scoreFillClass(pct: number): string {
  if (pct < 30) return "bg-red-500";
  if (pct < 60) return "bg-amber-500";
  return "bg-emerald-500";
}

const SCORE_ROWS = [
  { key: "website", label: "Website", max: 30 },
  { key: "social", label: "Social", max: 20 },
  { key: "lead_capture", label: "Lead capture", max: 20 },
  { key: "payments", label: "Payments", max: 20 },
  { key: "local_signal", label: "Local signal", max: 10 },
] as const;

export function DigitalReadinessCard({ lead }: { lead: Lead }) {
  let breakdown: Record<string, number> = {};
  try {
    if (typeof lead.scoring_breakdown === "string") {
      breakdown = JSON.parse(lead.scoring_breakdown);
    } else if (lead.scoring_breakdown && typeof lead.scoring_breakdown === "object") {
      breakdown = lead.scoring_breakdown as Record<string, number>;
    }
  } catch {
    breakdown = {};
  }

  const score = typeof lead.digital_score === "number" ? lead.digital_score : 0;
  const maturity = humanize(lead.digital_maturity || "");

  const barsRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(barsRef, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const mounted = useMounted();
  const animateBars = mounted && (inView || reduce);

  const rows = SCORE_ROWS.map((row) => {
    const value = Number(breakdown[row.key] || 0);
    const pct = row.max ? Math.max(0, Math.min(100, (value / row.max) * 100)) : 0;
    return { ...row, value, pct };
  });

  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Digital readiness</CardEyebrow>

        <div className="mt-4 grid sm:grid-cols-[auto_1fr] gap-6 sm:gap-8 items-start sm:items-center">
          <div className="flex items-center justify-center sm:justify-start shrink-0">
            <RadialChart
              value={score}
              max={100}
              size={184}
              thickness={14}
              caption={maturity || "Score"}
              ariaLabel={`Digital readiness score ${score} out of 100${
                maturity ? `, ${maturity}` : ""
              }`}
            />
          </div>

          <div ref={barsRef} className="min-w-0 w-full">
            {rows.map((row, i) => {
              const widthTarget = animateBars ? `${row.pct}%` : "0%";
              const fillClass = scoreFillClass(row.pct);
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-1 sm:grid-cols-[minmax(0,140px)_1fr_auto] sm:items-center gap-x-4 gap-y-1.5 py-2.5 sm:py-2 text-sm"
                >
                  <div className="text-muted truncate font-medium">{row.label}</div>
                  <div className="h-2 bg-line rounded-full overflow-hidden min-w-0">
                    <m.div
                      initial={{ width: "0%" }}
                      animate={{ width: widthTarget }}
                      transition={{
                        duration: 0.9,
                        delay: i * 0.08,
                        ease: "easeOut",
                      }}
                      className={`h-full rounded-full ${fillClass}`}
                    />
                  </div>
                  <div className="font-mono tabular-nums text-ink whitespace-nowrap text-left sm:text-right">
                    <span className="font-semibold">{row.value}</span>
                    <span className="text-subtle font-sans"> / {row.max}</span>
                    <span className="text-subtle font-sans"> · {Math.round(row.pct)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </m.section>
  );
}
