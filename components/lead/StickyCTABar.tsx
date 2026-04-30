"use client";

import { useEffect, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Calendar, Mail, MessageCircle } from "lucide-react";
import { PopupModal } from "react-calendly";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { Lead } from "@/lib/supabase";

function calendlyUrl(): string {
  return (
    process.env.NEXT_PUBLIC_CALENDLY_URL?.trim().replace(/\/?$/, "") ||
    "https://calendly.com/convergeo/discovery"
  );
}

function whatsappHref(companyDisplay: string): string | null {
  const dial =
    process.env.NEXT_PUBLIC_CONVERGEO_WHATSAPP?.replace(/\D/g, "") ?? "";
  if (!dial) return null;
  const text = encodeURIComponent(
    `Hi Prosper — I saw the Convergeo profile you put together for ${companyDisplay}. Let's talk next steps.`
  );
  return `https://wa.me/${dial}?text=${text}`;
}

export function StickyCTABar({
  lead,
  replyMailHref,
}: {
  lead: Lead;
  replyMailHref: string | null;
}) {
  const reduce = useReducedMotion();
  const company = lead.trading_name || lead.company_name || "our business";

  const [mounted, setMounted] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);

  const waHref = whatsappHref(company);

  useEffect(() => {
    void Promise.resolve().then(() => {
      setMounted(true);
    });
  }, []);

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
    <>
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
            Next step · book, WhatsApp, or reply by email
          </p>
          <div className="flex flex-wrap items-stretch justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              className="flex-[1_1_45%] min-w-[148px] sm:flex-none sm:min-w-[200px]"
              onClick={() => setCalOpen(true)}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Book 15-min call
            </Button>
            {waHref ? (
              <ButtonLink
                href={waHref}
                variant="secondary"
                size="sm"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-[1_1_45%] min-w-[148px] sm:flex-none sm:min-w-[200px]"
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden />
                WhatsApp Prosper
              </ButtonLink>
            ) : null}
            {replyMailHref ? (
              <ButtonLink
                href={replyMailHref}
                variant="secondary"
                size="sm"
                className="flex-[1_1_45%] min-w-[148px] sm:flex-none sm:min-w-[176px]"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-convergeo-orange" aria-hidden />
                Reply via email
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </m.div>

      {mounted ? (
        <PopupModal
          open={calOpen}
          rootElement={document.body}
          onModalClose={() => setCalOpen(false)}
          url={calendlyUrl()}
          prefill={{
            email: lead.contact_email || undefined,
            name:
              `${lead.trading_name || ""}`.trim() ||
              `${lead.company_name || ""}`.trim() ||
              undefined,
          }}
        />
      ) : null}
    </>
  );
}
