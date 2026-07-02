"use client";

import useSWR from "swr";
import { useMemo, useState } from "react";
import { Loader2, Mailbox } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, verificationVariant } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn, humanize, timeAgo } from "@/lib/utils";

type Row = {
  id: number;
  company_name: string | null;
  trading_name: string | null;
  contact_email: string | null;
  phone: string | null;
  whatsapp: string | null;
  email_verification_status: string | null;
  pipeline_status: string | null;
  sent_at: string | null;
  replied_at: string | null;
  bounce_reason: string | null;
  recheck_count: number | null;
  last_recheck_at: string | null;
};

type ApiResponse = { leads: Row[]; count: number };

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

const inputCls =
  "w-full bg-elevated border border-line rounded-md px-2 py-1.5 text-xs text-ink placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/40 focus:border-transparent";

type Edits = { contact_email?: string; phone?: string; whatsapp?: string };

export function NonRepliesPage() {
  const { data, error, isLoading, mutate } = useSWR<ApiResponse>(
    "/api/admin/non-replies",
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 30_000 }
  );

  const leads = useMemo(() => data?.leads ?? [], [data?.leads]);

  const [edits, setEdits] = useState<Record<number, Edits>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [errorByRow, setErrorByRow] = useState<Record<number, string>>({});

  function getValue(row: Row, key: keyof Edits): string {
    const draft = edits[row.id]?.[key];
    if (draft !== undefined) return draft;
    return row[key] ?? "";
  }

  function isDirty(row: Row): boolean {
    const e = edits[row.id];
    if (!e) return false;
    return (
      (e.contact_email !== undefined && e.contact_email !== (row.contact_email ?? "")) ||
      (e.phone !== undefined && e.phone !== (row.phone ?? "")) ||
      (e.whatsapp !== undefined && e.whatsapp !== (row.whatsapp ?? ""))
    );
  }

  function setField(id: number, key: keyof Edits, value: string) {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  }

  async function save(row: Row) {
    const e = edits[row.id];
    if (!e || !isDirty(row)) return;
    setSavingId(row.id);
    setErrorByRow((prev) => {
      const n = { ...prev };
      delete n[row.id];
      return n;
    });
    try {
      const r = await fetch(`/api/admin/leads/${row.id}/recheck`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          contact_email: e.contact_email,
          phone: e.phone,
          whatsapp: e.whatsapp,
        }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.error || `HTTP ${r.status}`);
      setEdits((prev) => {
        const n = { ...prev };
        delete n[row.id];
        return n;
      });
      mutate();
    } catch (err) {
      setErrorByRow((prev) => ({
        ...prev,
        [row.id]: err instanceof Error ? err.message : "Failed",
      }));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="mb-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Non-Replies</h1>
        <p className="mt-1 text-sm text-muted">
          Stuck sends, bounces, and bad email addresses · fix the contact and re-qualify
        </p>
      </div>

      <Card padding="md" className="bg-elevated/50 flex items-center justify-between gap-4">
        {isLoading ? (
          <Skeleton className="h-5 w-48" />
        ) : (
          <p className="text-sm">
            <span className="font-semibold text-ink tabular-nums">{leads.length}</span>{" "}
            stuck leads — sent &gt; 7 days with no reply, bounces, or invalid contact paths
          </p>
        )}
      </Card>

      <Card padding="none" className="overflow-hidden">
        {error && (
          <div className="p-4 text-sm text-red-600 dark:text-red-400">
            Couldn&apos;t load: {String((error as Error).message ?? error)}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-elevated border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-3 w-16">ID</th>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3 w-56">Email</th>
                <th className="px-3 py-3 w-40">Phone</th>
                <th className="px-3 py-3 w-44">WhatsApp</th>
                <th className="px-3 py-3 w-32">Verification</th>
                <th className="px-3 py-3 w-28">Sent</th>
                <th className="px-3 py-3">Bounce reason</th>
                <th className="px-3 py-3 w-44 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-3 py-3">
                        <Skeleton className="h-3 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-muted">
                    <Mailbox className="h-8 w-8 mx-auto mb-2 opacity-60" />
                    No stuck leads — every send is either replied or still warming.
                  </td>
                </tr>
              ) : (
                leads.map((l) => {
                  const dirty = isDirty(l);
                  const saving = savingId === l.id;
                  const ver = (l.email_verification_status || "").toLowerCase();
                  const verBad =
                    ver === "invalid" || ver === "no_email" || ver === "disposable";
                  const rowErr = errorByRow[l.id];
                  return (
                    <tr key={l.id} className="border-b border-line last:border-b-0 align-top">
                      <td className="px-3 py-3 tabular-nums text-muted font-mono text-xs">
                        {l.id}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-ink">
                          {l.company_name || "—"}
                        </div>
                        {l.trading_name && (
                          <div className="text-[11px] text-muted">{l.trading_name}</div>
                        )}
                        {(l.recheck_count ?? 0) > 0 && (
                          <div className="text-[10px] text-subtle mt-0.5">
                            Rechecked {l.recheck_count}× · last{" "}
                            {timeAgo(l.last_recheck_at)}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="email"
                          value={getValue(l, "contact_email")}
                          onChange={(e) =>
                            setField(l.id, "contact_email", e.target.value)
                          }
                          placeholder="info@company.zm"
                          className={inputCls}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={getValue(l, "phone")}
                          onChange={(e) => setField(l.id, "phone", e.target.value)}
                          placeholder="+260…"
                          className={inputCls}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={getValue(l, "whatsapp")}
                          onChange={(e) =>
                            setField(l.id, "whatsapp", e.target.value)
                          }
                          placeholder="260XXXXXXXXX"
                          className={inputCls}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={
                            verBad
                              ? "danger"
                              : ver === "unknown" || ver === "unknown_zm_review"
                                ? "warning"
                                : verificationVariant(l.email_verification_status)
                          }
                          size="sm"
                        >
                          {humanize(l.email_verification_status || "—")}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted whitespace-nowrap">
                        {timeAgo(l.sent_at)}
                      </td>
                      <td className="px-3 py-3">
                        {l.bounce_reason ? (
                          <span
                            title={l.bounce_reason}
                            className="text-xs text-muted line-clamp-2 cursor-help"
                          >
                            {l.bounce_reason}
                          </span>
                        ) : (
                          <span className="text-xs text-subtle">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex flex-col items-end gap-1">
                          <Button
                            size="sm"
                            variant={dirty ? "primary" : "secondary"}
                            disabled={!dirty || saving}
                            onClick={() => save(l)}
                          >
                            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {saving ? "Saving…" : "Save & Re-qualify"}
                          </Button>
                          {rowErr && (
                            <span className={cn("text-[10px] text-red-600 dark:text-red-400")}>
                              {rowErr}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
