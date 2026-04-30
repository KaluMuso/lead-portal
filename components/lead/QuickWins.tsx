"use client";

import {
  Globe,
  Share2,
  MessageSquareText,
  CreditCard,
  MapPinCheck,
  type LucideIcon,
} from "lucide-react";
import { m } from "framer-motion";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { staggerItem } from "@/lib/motion";
import { QUICK_WINS, type QuickWinKey, worstQuickWinKeys } from "@/lib/quick-wins";

const ICON_BY_KEY: Record<QuickWinKey, LucideIcon> = {
  website: Globe,
  social: Share2,
  lead_capture: MessageSquareText,
  payments: CreditCard,
  local_signal: MapPinCheck,
};

function parseBreakdown(leadBreakdown: unknown): Record<string, number> {
  try {
    if (typeof leadBreakdown === "string") return JSON.parse(leadBreakdown) as Record<string, number>;
    if (leadBreakdown && typeof leadBreakdown === "object") return leadBreakdown as Record<string, number>;
  } catch {
    /* ignore */
  }
  return {};
}

export function QuickWins({ scoringBreakdown }: { scoringBreakdown: unknown }) {
  const breakdown = parseBreakdown(scoringBreakdown);
  const worst = worstQuickWinKeys(breakdown);

  if (worst.length === 0) return null;

  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Top 3 quick wins for you</CardEyebrow>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          Rooted in gaps we see across your readiness pillars — prioritized by upside if you tighten them first.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {worst.map((key, i) => {
            const item = QUICK_WINS[key];
            const Icon = ICON_BY_KEY[key];
            return (
              <article
                key={key}
                className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
              >
                <div className="flex items-start gap-3">
                  <IconBox tone="accent" className="h-10 w-10 shrink-0">
                    <Icon className="h-4 w-4" />
                  </IconBox>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-convergeo-orange uppercase tracking-wider">
                      Quick win #{i + 1}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-ink leading-snug">{item.title}</h3>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed">{item.impact}</p>
                <p className="mt-auto rounded-md bg-convergeo-orange/[0.08] px-3 py-1.5 text-[11px] font-medium text-ink dark:bg-convergeo-orange/15">
                  {item.effort}
                </p>
              </article>
            );
          })}
        </div>
      </Card>
    </m.section>
  );
}
