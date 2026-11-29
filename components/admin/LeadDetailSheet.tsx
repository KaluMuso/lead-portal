"use client";

import useSWR from "swr";
import { useState } from "react";
import { Check, Copy, ExternalLink, Mail, MessageCircle, Pencil } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/Sheet";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { Badge, pipelineVariant, verificationVariant } from "@/components/ui/Badge";
import { Skeleton, SkeletonStack } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { WebsiteLink } from "@/components/shared/WebsiteLink";
import { DigitalReadinessBreakdown } from "@/components/lead/DigitalReadinessBreakdown";
import {
  ResearchFieldButton,
  type ResearchableField,
} from "@/components/admin/ResearchFieldButton";
import { displayUrl, normalizeExternalUrl } from "@/lib/url";
import { humanize, timeAgo } from "@/lib/utils";
import { ApproveLeadsDialog, rejectLeads } from "@/components/admin/ApproveLeadsDialog";
import type { Lead } from "@/lib/supabase";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

interface FullLead extends Lead {
  email1_subject?: string | null;
  email1_body?: string | null;
  whatsapp_body?: string | null;
  sent_at?: string | null;
}

export function LeadDetailSheet({
  leadId,
  open,
  onClose,
  onEdit,
  onChanged,
}: {
  leadId: number | null;
  open: boolean;
  onClose: () => void;
  onEdit?: (id: number) => void;
  /** Called after this lead was approved or rejected, with a plain-English result. */
  onChanged?: (message: string) => void;
}) {
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, isLoading, mutate } = useSWR<{ lead: FullLead }>(
    leadId !== null ? `/api/admin/leads/${leadId}` : null,
    fetcher,
    { revalidateOnFocus: false }
  );
  const lead = data?.lead;

  async function reject() {
    if (!lead || rejecting) return;
    setRejecting(true);
    setActionError(null);
    try {
      const { message } = await rejectLeads([lead.id]);
      await mutate();
      onChanged?.(message);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setRejecting(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent size="lg">
        <SheetHeader>
          {isLoading || !lead ? (
            <>
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3 w-1/3 mt-2" />
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pr-10">
                <div className="min-w-0">
                  <SheetTitle>{lead.trading_name || lead.company_name || "Unknown lead"}</SheetTitle>
                  <SheetDescription>
                    {[humanize(lead.sector || ""), lead.primary_city, lead.primary_province]
                      .filter(Boolean)
                      .join(" · ")}
                  </SheetDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={pipelineVariant(lead.pipeline_status)} dot>
                    {humanize(lead.pipeline_status || "—")}
                  </Badge>
                  <Badge variant={verificationVariant(lead.email_verification_status)}>
                    {humanize(lead.email_verification_status || "—")}
                  </Badge>
                  {onEdit && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onEdit(lead.id)}
                      aria-label="Edit lead"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetHeader>

        <SheetBody className="space-y-5">
          {!lead || isLoading ? (
            <>
              <SkeletonStack rows={4} />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </>
          ) : (
            <>
              {lead.pipeline_status === "awaiting_approval" && (
                <Card padding="md" variant="accent">
                  <CardEyebrow>Awaiting your approval</CardEyebrow>
                  <p className="mt-2 text-sm text-ink">
                    Review the drafted outreach below. Approving queues it for your n8n outreach
                    workflow to send.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="primary" onClick={() => setApproveOpen(true)}>
                      Approve &amp; send
                    </Button>
                    <Button size="sm" variant="secondary" onClick={reject} loading={rejecting}>
                      Reject
                    </Button>
                  </div>
                  {actionError && (
                    <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
                      Couldn&apos;t update lead: {actionError}
                    </p>
                  )}
                </Card>
              )}

              <PublicLinkBlock token={lead.access_token} email={lead.contact_email} />

              <Card padding="md">
                <CardEyebrow>Summary</CardEyebrow>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {lead.summary || <span className="text-muted italic">No summary on file.</span>}
                </p>
              </Card>

              <DetailGrid lead={lead} onResearched={() => mutate()} />

              <Card padding="md">
                <CardEyebrow>Digital readiness</CardEyebrow>
                <DigitalReadinessBreakdown lead={lead} sectorBenchmark={null} />
              </Card>

              {lead.conversion_trigger && (
                <Card padding="md" variant="accent">
                  <CardEyebrow>Conversion trigger</CardEyebrow>
                  <p className="mt-2 text-sm leading-relaxed">{lead.conversion_trigger}</p>
                  {lead.personalized_hook && (
                    <p className="mt-2 text-xs text-muted italic">{lead.personalized_hook}</p>
                  )}
                </Card>
              )}

              {lead.pipeline_status === "awaiting_approval" &&
                !lead.email1_body &&
                !lead.whatsapp_body && (
                  <p className="text-sm text-muted italic">
                    No drafted outreach on file for this lead yet.
                  </p>
                )}
              {lead.email1_body && (
                <CodeBlock
                  title="Email body (cold #1)"
                  subtitle={lead.email1_subject || ""}
                  body={lead.email1_body}
                />
              )}
              {lead.whatsapp_body && (
                <CodeBlock title="WhatsApp body" body={lead.whatsapp_body} />
              )}

              <div className="text-xs text-muted">
                Created {timeAgo(lead.created_at)} · Last enriched {timeAgo(lead.last_enriched_at)}
                {lead.sent_at ? ` · Sent ${timeAgo(lead.sent_at)}` : ""}
              </div>
            </>
          )}
        </SheetBody>
      </SheetContent>
      {lead && (
        <ApproveLeadsDialog
          open={approveOpen}
          onOpenChange={setApproveOpen}
          leads={[
            {
              id: lead.id,
              name: lead.trading_name || lead.company_name || `Lead #${lead.id}`,
              status: lead.pipeline_status,
            },
          ]}
          onDone={async (message) => {
            await mutate();
            onChanged?.(message);
          }}
        />
      )}
    </Sheet>
  );
}

function PublicLinkBlock({
  token,
  email,
}: {
  token: string | null;
  email: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const url =
    typeof window !== "undefined" && token
      ? `${window.location.origin}/lead/${token}`
      : token
      ? `/lead/${token}`
      : "";

  if (!token) return null;

  return (
    <Card padding="md" variant="muted">
      <CardEyebrow>Public lead URL</CardEyebrow>
      <div className="mt-2 flex flex-col sm:flex-row gap-2 sm:items-center">
        <code className="flex-1 min-w-0 truncate rounded-md bg-canvas border border-line px-3 py-2 font-mono text-xs text-ink">
          {url}
        </code>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              } catch {
                /* clipboard blocked — ignore */
              }
            }}
            aria-label="Copy public URL"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <a
            href={url || "#"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium border border-line bg-surface hover:bg-elevated transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </a>
          {email && (
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(
                "Your Convergeo profile"
              )}&body=${encodeURIComponent(
                `Here's what we've found about your business:\n\n${url}\n\nReply if anything's off — happy to fix.`
              )}`}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium bg-convergeo-orange text-white hover:bg-convergeo-600 transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              Send via Email
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}

type DetailFieldDef = {
  label: string;
  value: string | null;
  href?: string;
  research?: ResearchableField;
  invalid?: boolean;
};

function DetailGrid({
  lead,
  onResearched,
}: {
  lead: FullLead;
  onResearched?: () => void;
}) {
  const emailInvalid = lead.email_verification_status === "invalid";

  const detailFields: DetailFieldDef[] = [
    { label: "Company name", value: lead.company_name },
    { label: "Trading name", value: lead.trading_name },
    {
      label: "Email",
      value: lead.contact_email,
      href: lead.contact_email ? `mailto:${lead.contact_email}` : undefined,
      research: "contact_email",
      invalid: emailInvalid,
    },
    {
      label: "Phone",
      value: lead.phone,
      href: lead.phone ? `tel:${lead.phone.replace(/\s+/g, "")}` : undefined,
      research: "phone",
    },
    {
      label: "WhatsApp",
      value: lead.whatsapp,
      href: lead.whatsapp
        ? `https://wa.me/${lead.whatsapp.replace(/[^0-9]/g, "")}`
        : undefined,
      research: "whatsapp",
    },
    {
      label: "Facebook",
      value: lead.facebook ? displayUrl(lead.facebook) || lead.facebook.trim() : null,
      href: normalizeExternalUrl(lead.facebook) ?? undefined,
      research: "facebook",
    },
    {
      label: "Score",
      value:
        typeof lead.digital_score === "number"
          ? `${lead.digital_score} / 100 · ${humanize(lead.digital_maturity || "")}`
          : null,
    },
  ];
  return (
    <Card padding="md">
      <CardEyebrow>Details</CardEyebrow>
      <dl className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
        {detailFields.slice(0, 5).map((f) => (
          <DetailField
            key={f.label}
            field={f}
            leadId={lead.id}
            onResearched={onResearched}
          />
        ))}
        <div key="website" className="min-w-0">
          <dt className="text-[10px] uppercase tracking-[0.16em] text-muted font-medium">Website</dt>
          <dd className="mt-0.5 break-all text-ink">
            {lead.website ? (
              <WebsiteLink website={lead.website} className="break-all" />
            ) : (
              <span className="inline-flex items-center gap-2 flex-wrap">
                <span className="text-subtle italic">Not on file</span>
                <ResearchFieldButton
                  leadId={lead.id}
                  field="website"
                  mode="find"
                  onSuccess={onResearched}
                />
              </span>
            )}
          </dd>
        </div>
        {detailFields.slice(5).map((f) => (
          <DetailField
            key={f.label}
            field={f}
            leadId={lead.id}
            onResearched={onResearched}
          />
        ))}
      </dl>
    </Card>
  );
}

function DetailField({
  field: f,
  leadId,
  onResearched,
}: {
  field: DetailFieldDef;
  leadId: number;
  onResearched?: () => void;
}) {
  const showFind = !f.value && !!f.research;
  const showReplace = !!f.value && !!f.research && !!f.invalid;

  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-[0.16em] text-muted font-medium">{f.label}</dt>
      <dd className="mt-0.5 break-all text-ink">
        {f.value ? (
          <span className="inline-flex items-center gap-2 flex-wrap">
            {f.href ? (
              <a
                href={f.href}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  showReplace
                    ? "line-through text-subtle"
                    : "hover:text-convergeo-orange transition-colors"
                }
              >
                {f.value}
              </a>
            ) : (
              <span className={showReplace ? "line-through text-subtle" : undefined}>
                {f.value}
              </span>
            )}
            {showReplace && f.research && (
              <ResearchFieldButton
                leadId={leadId}
                field={f.research}
                mode="replace"
                onSuccess={onResearched}
              />
            )}
          </span>
        ) : showFind && f.research ? (
          <span className="inline-flex items-center gap-2 flex-wrap">
            <span className="text-subtle italic">Not on file</span>
            <ResearchFieldButton
              leadId={leadId}
              field={f.research}
              mode="find"
              onSuccess={onResearched}
            />
          </span>
        ) : (
          <span className="text-subtle italic">—</span>
        )}
      </dd>
    </div>
  );
}

function CodeBlock({
  title,
  subtitle,
  body,
}: {
  title: string;
  subtitle?: string;
  body: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Card padding="md" variant="muted">
      <div className="flex items-start justify-between gap-3">
        <div>
          <CardEyebrow>{title}</CardEyebrow>
          {subtitle && (
            <div className="mt-1 text-sm font-medium text-ink truncate max-w-md">{subtitle}</div>
          )}
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(body);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {
              /* ignore */
            }
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="mt-3 whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink bg-canvas border border-line rounded-md p-3 max-h-72 overflow-auto">
{body}
      </pre>
      {title.toLowerCase().includes("whatsapp") && (
        <div className="mt-2 text-[11px] text-muted inline-flex items-center gap-1">
          <MessageCircle className="h-3 w-3" />
          Suitable for WhatsApp click-to-chat / Vergeo Instant-Connect.
        </div>
      )}
    </Card>
  );
}
