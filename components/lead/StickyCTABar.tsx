"use client";

import { useEffect, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/Button";
import {
  buildProsperReplyMailto,
  buildProsperTelHref,
  buildProsperWaUrl,
  getConvergeoWhatsappDial,
} from "@/lib/lead-public-links";
import { getPublicSiteOrigin } from "@/lib/site-origin";
import type { Lead } from "@/lib/supabase";

export function StickyCTABar({
  lead,
  replyMailHref,
}: {
  lead: Lead;
  replyMailHref: string | null;
}) {
  const reduce = useReducedMotion();
  const company = lead.trading_name || lead.company_name || "your team";

  const [pastHero, setPastHero] = useState(false);

  const portalUrl = `${getPublicSiteOrigin().replace(/\/$/, "")}/lead/${lead.access_token}`;
  const waHref = buildProsperWaUrl(company, portalUrl);
  const emailHref = replyMailHref ?? buildProsperReplyMailto(company);
  const telHref = getConvergeoWhatsappDial() ? buildProsperTelHref() : null;

  useEffect(() => {
    const sentinel = document.getElementById("lead-hero-sentinel");
    if (!sentinel) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const visible = !!(e?.isIntersecting ?? false);
        setPastHero(!visible);
      },
      { rootMargin: "-8% 0px -8% 0px", threshold: [0] }
    );
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  return (
    <m.div
      initial={reduce ? undefined : { y: 16, opacity: 0 }}
      animate={reduce ? undefined : { y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 280, damping: 30 }}
      className={cn(
        "fixed bottom-0 inset-x-0 z-[45] border-t border-line bg-canvas/95 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/80 transition-shadow duration-300",
        pastHero ? "shadow-[0_-14px_40px_-28px_rgba(0,0,0,0.45)]" : "shadow-soft"
      )}
      style={{
        paddingBottom: "calc(12px + env(safe-area-inset-bottom))",
      }}
      role="region"
      aria-label="Talk to Convergeo"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-3 pb-px">
        <p className="text-[11px] text-center text-muted uppercase tracking-[0.14em] font-semibold mb-2 hidden sm:block">
          Next step · WhatsApp, email, or call
        </p>
        <div className="flex flex-col sm:flex-row items-stretch justify-center gap-2">
          {waHref ? (
            <ButtonLink
              href={waHref}
              size="sm"
              target="_blank"
              rel="noopener noreferrer"
              className="!bg-convergeo-green hover:!bg-convergeo-green/90 text-white border-transparent shadow-soft min-w-[148px] sm:min-w-[200px]"
            >
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
              WhatsApp Prosper
            </ButtonLink>
          ) : null}
          <ButtonLink
            href={emailHref}
            variant="secondary"
            size="sm"
            className="min-w-[148px] sm:min-w-[176px]"
          >
            <Mail className="h-3.5 w-3.5 shrink-0 text-convergeo-blue" aria-hidden />
            Reply via email
          </ButtonLink>
          {telHref ? (
            <ButtonLink
              href={telHref}
              variant="secondary"
              size="sm"
              className="min-w-[148px] sm:min-w-[176px]"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-convergeo-orange" aria-hidden />
              Call us
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </m.div>
  );
}
