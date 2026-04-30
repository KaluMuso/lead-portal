"use client";

import { m } from "framer-motion";
import { Lightbulb } from "lucide-react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { staggerItem } from "@/lib/motion";
import type { Lead } from "@/lib/supabase";

export function GapCard({ lead }: { lead: Lead }) {
  if (!lead.conversion_trigger) return null;
  return (
    <m.section variants={staggerItem}>
      <Card padding="lg" className="bg-gradient-to-br from-convergeo-orange/[0.04] to-transparent">
        <div className="flex items-start gap-4">
          <IconBox tone="accent" className="h-11 w-11">
            <Lightbulb className="h-5 w-5" />
          </IconBox>
          <div className="flex-1 min-w-0">
            <CardEyebrow>The gap we spotted</CardEyebrow>
            <p className="mt-3 text-[15px] sm:text-base leading-relaxed text-ink">
              {lead.conversion_trigger}
            </p>
            {lead.personalized_hook && (
              <p className="mt-3 italic text-sm text-muted leading-relaxed">
                {lead.personalized_hook}
              </p>
            )}
          </div>
        </div>
      </Card>
    </m.section>
  );
}
