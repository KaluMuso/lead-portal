"use client";

import { m } from "framer-motion";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { RadialChart } from "@/components/charts/RadialChart";
import { staggerItem } from "@/lib/motion";
import { humanize } from "@/lib/utils";
import type { Lead } from "@/lib/supabase";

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

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-8 sm:gap-10 items-start sm:items-center">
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

          <div className="min-w-0 w-full flex flex-col">
            {[
              { key: "website", label: "Website", value: Number(breakdown?.website || 0), max: 30 },
              { key: "social", label: "Social", value: Number(breakdown?.social || 0), max: 20 },
              {
                key: "lead_capture",
                label: "Lead capture",
                value: Number(breakdown?.lead_capture || 0),
                max: 20,
              },
              { key: "payments", label: "Payments", value: Number(breakdown?.payments || 0), max: 20 },
              {
                key: "local_signal",
                label: "Local signal",
                value: Number(breakdown?.local_signal || 0),
                max: 10,
              },
            ].map((row) => {
              const pct = row.max ? Math.max(0, Math.min(100, (row.value / row.max) * 100)) : 0;
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-[140px_1fr_auto] items-center gap-x-4 py-2 text-sm"
                >
                  <div className="text-muted truncate">{row.label}</div>
                  <div className="h-2 bg-line rounded-full overflow-hidden min-w-0">
                    <div
                      className="h-full rounded-full bg-convergeo-orange transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="font-mono tabular-nums text-ink whitespace-nowrap">
                    <span className="font-semibold">{row.value}</span>
                    <span className="text-subtle"> / {row.max}</span>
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
