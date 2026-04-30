"use client";

import { m } from "framer-motion";
import { Mail, Phone, MessageCircle, Globe, MapPin, ExternalLink } from "lucide-react";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { IconBox } from "@/components/ui/IconBox";
import { staggerItem } from "@/lib/motion";
import { normalizeExternalUrl, displayUrl } from "@/lib/url";
import { compactUrl, cn } from "@/lib/utils";
import type { Lead } from "@/lib/supabase";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13 22v-8h2.7l.4-3.1H13V8.9c0-.9.3-1.5 1.5-1.5H16v-2.7c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.4H7.4V14h2.6v8H13z" />
    </svg>
  );
}

interface Row {
  label: string;
  value: string | null;
  icon: React.ReactNode;
  href?: string | null;
  /** Native web URL: https href, orange link + external icon */
  external?: boolean;
}

function Field({ row }: { row: Row }) {
  const empty = !row.value || (row.external ? !row.href : false);
  return (
    <div className="flex items-start gap-3 py-2.5">
      <IconBox tone={empty ? "muted" : "accent"}>{row.icon}</IconBox>
      <div className="flex-1 min-w-0">
        <div className="text-[10px] uppercase tracking-[0.16em] text-muted font-medium">
          {row.label}
        </div>
        {empty ? (
          <div
            className={cn(
              "mt-0.5 text-sm text-subtle italic",
              "border-b border-dashed border-line inline-block pr-3"
            )}
          >
            Not on file
          </div>
        ) : row.external && row.href ? (
          <a
            href={row.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-convergeo-orange hover:text-convergeo-600 transition-colors break-all"
          >
            {row.value}
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
          </a>
        ) : row.href ? (
          <a
            href={row.href}
            target={row.href.startsWith("http") ? "_blank" : undefined}
            rel={row.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="mt-0.5 text-sm text-ink hover:text-convergeo-orange transition-colors break-all"
          >
            {row.value}
          </a>
        ) : (
          <div className="mt-0.5 text-sm text-ink break-all">{row.value}</div>
        )}
      </div>
    </div>
  );
}

export function ContactCard({
  lead,
  websiteAbsoluteUrl,
}: {
  lead: Lead;
  websiteAbsoluteUrl?: string | null;
}) {
  const websiteHref = websiteAbsoluteUrl ?? normalizeExternalUrl(lead.website);
  const rows: Row[] = [
    {
      label: "Email",
      value: lead.contact_email,
      icon: <Mail className="h-4 w-4" />,
      href: lead.contact_email ? `mailto:${lead.contact_email}` : null,
    },
    {
      label: "Phone",
      value: lead.phone,
      icon: <Phone className="h-4 w-4" />,
      href: lead.phone ? `tel:${lead.phone.replace(/\s+/g, "")}` : null,
    },
    {
      label: "WhatsApp",
      value: lead.whatsapp,
      icon: <MessageCircle className="h-4 w-4" />,
      href: lead.whatsapp
        ? `https://wa.me/${lead.whatsapp.replace(/[^0-9]/g, "")}`
        : null,
    },
    {
      label: "Website",
      value: lead.website ? displayUrl(lead.website) : null,
      icon: <Globe className="h-4 w-4" />,
      href: websiteHref,
      external: true,
    },
    {
      label: "Facebook",
      value: lead.facebook ? compactUrl(lead.facebook) : null,
      icon: <FacebookIcon className="h-4 w-4" />,
      href: lead.facebook || null,
    },
    {
      label: "Location",
      value:
        [lead.primary_city, lead.primary_province].filter(Boolean).join(", ") || null,
      icon: <MapPin className="h-4 w-4" />,
    },
  ];

  return (
    <m.section variants={staggerItem}>
      <Card padding="lg">
        <CardEyebrow>Contact details on file</CardEyebrow>
        <div className="mt-3 divide-y divide-line">
          {rows.map((r) => (
            <Field key={r.label} row={r} />
          ))}
        </div>
      </Card>
    </m.section>
  );
}
