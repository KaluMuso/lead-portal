"use client";

import { Quote } from "lucide-react";
import { m } from "framer-motion";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { staggerItem } from "@/lib/motion";
import type { ResolvedCaseStudy } from "@/lib/case-studies";

export function CaseStudyCard({ study }: { study: ResolvedCaseStudy }) {
  return (
    <m.section variants={staggerItem}>
      <Card padding="lg" variant="muted" className="border-strong/70">
        <div className="flex items-start gap-4">
          <IconBox tone="accent" className="h-11 w-11 shrink-0">
            <Quote className="h-5 w-5" aria-hidden />
          </IconBox>
          <div className="flex-1 min-w-0">
            <CardEyebrow>{study.matchLabel}</CardEyebrow>
            <div className="mt-2 text-[11px] font-semibold text-convergeo-orange">{study.company}</div>
            <h3 className="mt-1 text-lg font-semibold text-ink leading-snug">{study.headline}</h3>
            <div className="mt-4 grid gap-3 text-sm leading-relaxed sm:grid-cols-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted font-medium">Before</p>
                <p className="mt-2 text-muted">{study.before}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted font-medium">After</p>
                <p className="mt-2 text-ink">{study.after}</p>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center rounded-full border border-convergeo-orange/30 bg-convergeo-orange/[0.07] px-3 py-1 text-xs font-semibold text-convergeo-orange dark:bg-convergeo-orange/10">
              {study.metric}
            </div>
          </div>
        </div>
      </Card>
    </m.section>
  );
}
