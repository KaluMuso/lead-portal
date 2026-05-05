"use client";

import useSWR from "swr";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/Sheet";
import { ResearchFieldButton } from "@/components/admin/ResearchFieldButton";
import { parseSkipReason, type SkipReasonKind } from "@/lib/skip-reason";
import { cn, humanize, timeAgo } from "@/lib/utils";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

type Row = {
  id: number;
  company_name: string | null;
  trading_name: string | null;
  sector: string | null;
  primary_city: string | null;
  notes: string | null;
  contact_email: string | null;
  updated_at: string | null;
  email_verification_status: string | null;
};

export function OmittedLeadsPage() {
  const { data, error, isLoading, mutate } = useSWR<{ leads: Row[] }>(
    "/api/admin/omitted",
    fetcher,
    { revalidateOnFocus: false }
  );

  const leads = useMemo(() => data?.leads ?? [], [data?.leads]);

  const [reasonFilter, setReasonFilter] = useState<SkipReasonKind | "all">("all");
  const [sectorSel, setSectorSel] = useState<Set<string>>(new Set());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [modalId, setModalId] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [wa, setWa] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const stats = useMemo(() => {
    let invalid = 0;
    let no_email = 0;
    let manual = 0;
    for (const l of leads) {
      const k = parseSkipReason(l.notes);
      if (k === "invalid") invalid += 1;
      else if (k === "no_email") no_email += 1;
      else if (k === "manual") manual += 1;
    }
    return { invalid, no_email, manual, total: leads.length };
  }, [leads]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    for (const l of leads) {
      if (l.sector?.trim()) s.add(l.sector.trim());
    }
    return [...s].sort();
  }, [leads]);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const kind = parseSkipReason(l.notes);
      if (reasonFilter !== "all" && kind !== reasonFilter) return false;
      if (sectorSel.size > 0 && (!l.sector || !sectorSel.has(l.sector.trim()))) return false;
      if (from && l.updated_at && l.updated_at.slice(0, 10) < from) return false;
      if (to && l.updated_at && l.updated_at.slice(0, 10) > to) return false;
      return true;
    });
  }, [leads, reasonFilter, sectorSel, from, to]);

  async function submitReactivate() {
    if (modalId === null) return;
    setSubmitting(true);
    try {
      const r = await fetch("/api/admin/reactivate-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: modalId,
          contact_email: email || undefined,
          whatsapp: wa || undefined,
        }),
      });
      if (r.ok) {
        setModalId(null);
        setEmail("");
        setWa("");
        mutate();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activeLead = leads.find((l) => l.id === modalId);

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Omitted</h1>
        <p className="mt-1 text-sm text-muted">Skipped leads · re-introduce with verified contact paths</p>
      </div>

      <Card padding="md" className="flex flex-wrap gap-4 items-center justify-between bg-elevated/50">
        {isLoading ? (
          <Skeleton className="h-6 w-64" />
        ) : (
          <p className="text-sm">
            <span className="font-semibold text-ink tabular-nums">{stats.total}</span> leads skipped —{" "}
            <span className="text-muted">{stats.invalid} invalid email · </span>
            <span className="text-muted">{stats.no_email} no email path · </span>
            <span className="text-muted">{stats.manual} manual</span>
          </p>
        )}
      </Card>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-muted">Skip reason</span>
        {(["all", "invalid", "no_email", "manual", "unknown"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setReasonFilter(k)}
            className={cn(
              "rounded-full px-3 py-1 text-xs border",
              reasonFilter === k
                ? "border-convergeo-orange bg-convergeo-orange/10"
                : "border-line bg-surface"
            )}
          >
            {k === "all" ? "All" : humanize(k)}
          </button>
        ))}
      </div>

      {sectors.length > 0 && (
        <div className="flex flex-wrap gap-1">
          <span className="text-xs text-muted mr-2">Sector</span>
          {sectors.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() =>
                setSectorSel((prev) => {
                  const n = new Set(prev);
                  if (n.has(s)) n.delete(s);
                  else n.add(s);
                  return n;
                })
              }
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] border",
                sectorSel.has(s)
                  ? "border-convergeo-orange bg-convergeo-orange/10"
                  : "border-line bg-elevated"
              )}
            >
              {humanize(s)}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-3 items-center text-xs">
        <label className="flex items-center gap-2">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-md border border-line bg-surface px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-2">
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-md border border-line bg-surface px-2 py-1"
          />
        </label>
      </div>

      <Card padding="none" className="overflow-hidden">
        {error && (
          <div className="p-4 text-sm text-red-600 dark:text-red-400">{String(error.message)}</div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-elevated border-b border-line text-left text-[11px] uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Sector</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Why skipped</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8">
                    <Skeleton className="h-24 w-full" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted">
                    No omitted leads match filters.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="border-b border-line hover:bg-elevated/60">
                    <td className="px-4 py-3 font-medium">
                      {l.trading_name || l.company_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted">{humanize(l.sector || "")}</td>
                    <td className="px-4 py-3 text-muted">{l.primary_city || "—"}</td>
                    <td className="px-4 py-3 max-w-xs">
                      <Badge variant="neutral" size="sm" className="mb-1">
                        {humanize(parseSkipReason(l.notes))}
                      </Badge>
                      <div className="text-[11px] text-muted line-clamp-2">{l.notes || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-muted whitespace-nowrap text-xs">
                      {l.updated_at ? timeAgo(l.updated_at) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setModalId(l.id);
                          setEmail(l.contact_email || "");
                          setWa("");
                        }}
                      >
                        Re-introduce
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Sheet open={modalId !== null} onOpenChange={(o) => !o && setModalId(null)}>
        <SheetContent size="md">
          <SheetHeader>
            <SheetTitle>Re-introduce lead</SheetTitle>
            <SheetDescription>
              {activeLead?.trading_name || activeLead?.company_name || "Lead"} — add a researched email
              so LIE can re-verify and queue the Telegram card.
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-medium text-muted">Contact email</label>
                {modalId !== null && (
                  <ResearchFieldButton
                    leadId={modalId}
                    field="contact_email"
                    mode="find"
                    label="Find one for me"
                    size="sm"
                    onSuccess={(r) => {
                      if (r.value) setEmail(r.value);
                      mutate();
                    }}
                  />
                )}
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.zm"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm"
              />
              <p className="mt-1 text-[11px] text-muted">
                Overrides the skipped email path — QEV will run again after save.
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-muted">WhatsApp (optional)</label>
              <input
                type="text"
                value={wa}
                onChange={(e) => setWa(e.target.value)}
                placeholder="+260 …"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-line bg-surface text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModalId(null)}>
                Cancel
              </Button>
              <Button onClick={submitReactivate} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1" /> Saving…
                  </>
                ) : (
                  "Save & queue"
                )}
              </Button>
            </div>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </div>
  );
}
