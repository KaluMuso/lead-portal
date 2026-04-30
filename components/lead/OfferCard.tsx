"use client";

import { m } from "framer-motion";
import { Check, ArrowUpRight, Zap, MessageCircle, BarChart3 } from "lucide-react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { staggerItem } from "@/lib/motion";

const FEATURES = [
  {
    icon: <Zap className="h-4 w-4" />,
    title: "3–5 day deployment",
    body: "Vergeo Instant-Connect WhatsApp bridge live and routing inquiries within a week.",
  },
  {
    icon: <MessageCircle className="h-4 w-4" />,
    title: "WhatsApp inbox + automation",
    body: "Catch every inquiry, route it to the right person, never lose a sale to a missed message.",
  },
  {
    icon: <BarChart3 className="h-4 w-4" />,
    title: "Reporting that compiles itself",
    body: "Weekly summaries straight to your phone — no spreadsheet wrangling required.",
  },
];

export function OfferCard() {
  return (
    <m.section variants={staggerItem}>
      <Card padding="lg" variant="elevated">
        <CardEyebrow>What we&apos;d build for you</CardEyebrow>
        <p className="mt-3 text-[15px] leading-relaxed text-ink">
          Convergeo builds websites and apps for Zambian businesses, plus automation that handles
          the repetitive daily work — WhatsApp inquiries, order routing, reporting. We&apos;ve helped
          30+ Zambian businesses get this kind of setup running.
        </p>

        <ul className="mt-5 space-y-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex items-start gap-3">
              <span
                className="inline-flex shrink-0 mt-0.5 h-7 w-7 items-center justify-center rounded-full bg-convergeo-orange/10 text-convergeo-orange"
                aria-hidden
              >
                <Check className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-medium text-ink flex items-center gap-2">
                  <span className="text-convergeo-orange">{f.icon}</span>
                  {f.title}
                </div>
                <div className="text-sm text-muted leading-relaxed">{f.body}</div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-7 pt-5 border-t border-line flex flex-wrap items-center gap-3">
          <ButtonLink href="https://vergeo.company" target="_blank" rel="noreferrer" variant="primary">
            Visit vergeo.company
            <ArrowUpRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink
            href="mailto:convergeozambia@gmail.com"
            variant="tertiary"
          >
            Email us — convergeozambia@gmail.com
          </ButtonLink>
        </div>
      </Card>
    </m.section>
  );
}
