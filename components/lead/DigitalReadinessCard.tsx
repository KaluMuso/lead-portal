"use client";

import { m, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { RadialChart } from "@/components/charts/RadialChart";
import { staggerItem } from "@/lib/motion";
import { humanize } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";
import type { Lead } from "@/lib/supabase";

interface ScoreBarProps {
  label: string;
  value: number;
  max: number;
  delay?: number;
}

function ScoreBar({ label, value, max, delay = 0 }: ScoreBarProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const mounted = useMounted();
  const pct = Math.max(0, Math.min(100, (value / max) * 100));

  // Initial state must be identical on the server and on the first client
  // paint. We only let `inView` / `reduce` influence the animation once the
  // component has mounted on the client — this avoids React error #418.
  const target = mounted && (inView || reduce) ? `${pct}%` : 0;

  return (
    <div ref={ref} className="text-sm">
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-muted">{label}</span>
        <span className="tabular-nums text-ink font-medium">
          {value}
          <span className="text-muted"> / {max}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-line overflow-hidden">
        <m.div
          initial={{ width: 0 }}
          animate={{ width: target }}
          transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full bg-gradient-to-r from-convergeo-orange to-convergeo-400"
        />
      </div>
    </div>
  );
}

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

  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Digital readiness</CardEyebrow>

        <div className="mt-4 grid sm:grid-cols-[auto_1fr] gap-6 items-center">
          <div className="flex items-center justify-center sm:justify-start">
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

          <div className="space-y-3">
            <ScoreBar label="Website" value={Number(breakdown.website || 0)} max={30} delay={0.1} />
            <ScoreBar label="Social" value={Number(breakdown.social || 0)} max={20} delay={0.2} />
            <ScoreBar
              label="Lead capture"
              value={Number(breakdown.lead_capture || 0)}
              max={20}
              delay={0.3}
            />
            <ScoreBar label="Payments" value={Number(breakdown.payments || 0)} max={20} delay={0.4} />
            <ScoreBar
              label="Local signal"
              value={Number(breakdown.local_signal || 0)}
              max={10}
              delay={0.5}
            />
          </div>
        </div>
      </Card>
    </m.section>
  );
}
