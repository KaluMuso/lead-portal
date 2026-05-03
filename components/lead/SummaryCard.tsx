"use client";

import { m } from "framer-motion";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Pencil } from "lucide-react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { staggerItem } from "@/lib/motion";
import type { Lead } from "@/lib/supabase";

export function SummaryCard({ lead }: { lead: Lead }) {
  const summary = lead.summary?.trim() || null;
  const whatTheyDo = lead.what_they_do?.trim() || null;
  const digitalPresence = lead.digital_presence?.trim() || null;

  if (!summary && !whatTheyDo && !digitalPresence) return null;

  const display = lead.trading_name || lead.company_name || "your team";
  const mailto = `mailto:convergeozambia@gmail.com?subject=${encodeURIComponent(
    `Fix my Convergeo profile · ${lead.trading_name || lead.company_name || ""}`
  )}&body=${encodeURIComponent(
    "Hi Convergeo,\n\nThe following details on my profile are inaccurate:\n\n— "
  )}`;

  return (
    <m.section variants={staggerItem}>
      <Card variant="accent" padding="lg">
        <div className="flex items-start justify-between gap-4">
          <CardEyebrow>What we know about {display}</CardEyebrow>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                href={mailto}
                className="inline-flex items-center gap-1.5 text-[11px] text-muted hover:text-convergeo-orange transition-colors"
                aria-label="Reply to Convergeo to fix inaccurate information"
              >
                <Pencil className="h-3 w-3" />
                Inaccurate?
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                sideOffset={6}
                className="rounded-md border border-line bg-surface text-ink text-xs px-2.5 py-1.5 shadow-elevated z-50 max-w-[220px]"
              >
                Reply to fix this — we&apos;ll update or remove your record.
                <Tooltip.Arrow className="fill-[rgb(var(--bg-surface))]" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
        <div className="mt-4 space-y-3 leading-relaxed text-[15px] sm:text-base text-ink">
          {summary && <p>{summary}</p>}
          {whatTheyDo && (
            <p>
              <span className="text-convergeo-blue font-semibold">What they do — </span>
              {whatTheyDo}
            </p>
          )}
          {digitalPresence && (
            <p>
              <span className="text-convergeo-magenta font-semibold">Digital presence — </span>
              {digitalPresence}
            </p>
          )}
        </div>
      </Card>
    </m.section>
  );
}
