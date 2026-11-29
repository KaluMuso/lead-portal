"use client";

import useSWR from "swr";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  ExternalLink,
  Pencil,
  RotateCw,
  Search,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge, pipelineVariant, verificationVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { LeadDetailSheet } from "./LeadDetailSheet";
import { EditLeadModal } from "./EditLeadModal";
import { ApproveLeadsDialog, rejectLeads } from "./ApproveLeadsDialog";
import { cn, humanize } from "@/lib/utils";
import { detectLeadSource, type AdminLead, type LeadSource } from "@/lib/admin-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

type SortKey =
  | "id"
  | "company_name"
  | "trading_name"
  | "digital_score"
  | "pipeline_status"
  | "sector"
  | "primary_city"
  | "email_verification_status";
type SortDir = "asc" | "desc";

const PIPELINE_OPTIONS = [
  "awaiting_approval",
  "approved",
  "sent",
  "replied",
  "meeting_booked",
  "skipped",
  "unsubscribed",
  "new",
  "manual_pending",
  "pending_recheck",
] as const;

const SOURCE_LABELS: Record<LeadSource, string> = {
  manual: "Manual",
  yellow_pages: "Yellow Pages",
  smartsaver: "Smartsaver",
};

const SOURCE_IDS: LeadSource[] = ["manual", "yellow_pages", "smartsaver"];

function isLeadSource(v: string): v is LeadSource {
  return SOURCE_IDS.includes(v as LeadSource);
}

const COL_DEFS: Array<{ id: string; label: string }> = [
  { id: "select", label: "" },
  { id: "id", label: "ID" },
  { id: "company_name", label: "Company" },
  { id: "source", label: "Source" },
  { id: "sector", label: "Sector" },
  { id: "primary_city", label: "City" },
  { id: "contact_email", label: "Email" },
  { id: "digital_score", label: "Score" },
  { id: "pipeline_status", label: "Status" },
  { id: "email_verification_status", label: "Email check" },
  { id: "priority", label: "Priority" },
  { id: "link", label: "Link" },
];

const PAGE_SIZE = 50;

export function LeadsTab() {
  const { data, error, isLoading, mutate } = useSWR<{ leads: AdminLead[] }>(
    "/api/admin/leads",
    fetcher,
    { revalidateOnFocus: false }
  );

  const router = useRouter();
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState("");
  const [pipelineSel, setPipelineSel] = useState<Set<string>>(new Set());
  const [sectorSel, setSectorSel] = useState<Set<string>>(new Set());
  const [citySel, setCitySel] = useState<Set<string>>(new Set());
  const [verSel, setVerSel] = useState<Set<string>>(new Set());
  const [prioritySel, setPrioritySel] = useState<Set<string>>(new Set());
  const [sourceSel, setSourceSel] = useState<Set<LeadSource>>(() => {
    const fromUrl = (searchParams?.get("source") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(isLeadSource);
    return new Set<LeadSource>(fromUrl);
  });
  const [bouncedOnly, setBouncedOnly] = useState(false);

  // Persist source filter in URL so reloads/shareable links work
  useEffect(() => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    if (sourceSel.size === 0) {
      params.delete("source");
    } else {
      params.set("source", [...sourceSel].join(","));
    }
    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
    // Only react to selection changes — URL may also be touched by other concerns
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceSel]);

  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);
  const [openLeadId, setOpenLeadId] = useState<number | null>(null);
  const [editLeadId, setEditLeadId] = useState<number | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [showCols, setShowCols] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [visible, setVisible] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = { select: true };
    for (const c of COL_DEFS) {
      if (c.id !== "select") o[c.id] = true;
    }
    return o;
  });

  const leads = useMemo(() => data?.leads ?? [], [data?.leads]);

  const sectors = useMemo(() => {
    const s = new Set<string>();
    for (const l of leads) {
      if (l.sector?.trim()) s.add(l.sector.trim());
    }
    return [...s].sort();
  }, [leads]);

  const cities = useMemo(() => {
    const s = new Set<string>();
    for (const l of leads) {
      if (l.primary_city?.trim()) s.add(l.primary_city.trim());
    }
    return [...s].sort();
  }, [leads]);

  const verOpts = useMemo(() => {
    const s = new Set<string>();
    for (const l of leads) {
      s.add(l.email_verification_status || "—");
    }
    return [...s].sort();
  }, [leads]);

  const priorityOpts = useMemo(() => {
    const s = new Set<string>();
    for (const l of leads) {
      if (l.priority != null && String(l.priority).trim()) s.add(String(l.priority).trim());
    }
    return [...s].sort();
  }, [leads]);

  const filtered = useMemo(() => {
    let rows = leads;

    if (pipelineSel.size > 0) {
      rows = rows.filter((l) => pipelineSel.has(l.pipeline_status || ""));
    }
    if (sectorSel.size > 0) {
      rows = rows.filter((l) => l.sector && sectorSel.has(l.sector.trim()));
    }
    if (citySel.size > 0) {
      rows = rows.filter((l) => l.primary_city && citySel.has(l.primary_city.trim()));
    }
    if (verSel.size > 0) {
      rows = rows.filter((l) => verSel.has(l.email_verification_status || "—"));
    }
    if (prioritySel.size > 0) {
      rows = rows.filter(
        (l) => l.priority != null && prioritySel.has(String(l.priority).trim())
      );
    }
    if (sourceSel.size > 0) {
      rows = rows.filter((l) => sourceSel.has(detectLeadSource(l.lead_source, l.lead_key)));
    }
    if (bouncedOnly) {
      rows = rows.filter(
        (l) =>
          (l.email_verification_status || "").toLowerCase() === "invalid" &&
          !l.contact_email
      );
    }

    if (filter) {
      const q = filter.toLowerCase();
      rows = rows.filter((l) =>
        [
          l.company_name,
          l.trading_name,
          l.summary,
          l.sector,
          l.primary_city,
          l.contact_email,
          l.pipeline_status,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      );
    }

    rows = [...rows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return rows;
  }, [
    leads,
    filter,
    sortKey,
    sortDir,
    pipelineSel,
    sectorSel,
    citySel,
    verSel,
    prioritySel,
    sourceSel,
    bouncedOnly,
  ]);

  const bouncedCount = useMemo(
    () =>
      leads.filter(
        (l) =>
          (l.email_verification_status || "").toLowerCase() === "invalid" &&
          !l.contact_email
      ).length,
    [leads]
  );

  const sourceCounts = useMemo(() => {
    const counts: Record<LeadSource, number> = {
      manual: 0,
      yellow_pages: 0,
      smartsaver: 0,
    };
    for (const l of leads) counts[detectLeadSource(l.lead_source, l.lead_key)]++;
    return counts;
  }, [leads]);

  const sourceOptionsSorted = useMemo<LeadSource[]>(() => {
    return [...SOURCE_IDS].sort((a, b) => sourceCounts[b] - sourceCounts[a]);
  }, [sourceCounts]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  function toggleSort(k: SortKey) {
    if (sortKey === k) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(k);
      setSortDir(k === "id" || k === "digital_score" ? "desc" : "asc");
    }
  }

  function togglePipeline(id: string) {
    setPipelineSel((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      setPage(0);
      return n;
    });
  }

  function toggleSetTag(
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) {
    setter((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      setPage(0);
      return n;
    });
  }

  function toggleSource(id: LeadSource) {
    setSourceSel((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      setPage(0);
      return n;
    });
  }

  async function bulkPatch(pipeline_status: "skipped" | "awaiting_approval") {
    const ids = [...selected];
    if (ids.length === 0) return;
    const r = await fetch("/api/admin/leads/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ ids, pipeline_status }),
    });
    if (!r.ok) return;
    setSelected(new Set());
    mutate();
  }

  const selectedLeads = useMemo(
    () =>
      leads
        .filter((l) => selected.has(l.id))
        .map((l) => ({
          id: l.id,
          name: l.trading_name || l.company_name || `Lead #${l.id}`,
          status: l.pipeline_status,
        })),
    [leads, selected]
  );
  const awaitingSelected = selectedLeads.filter((l) => l.status === "awaiting_approval");

  async function rejectSelected() {
    if (awaitingSelected.length === 0 || rejecting) return;
    setRejecting(true);
    try {
      const { message } = await rejectLeads(awaitingSelected.map((l) => l.id));
      setNotice({ kind: "ok", text: message });
      setSelected(new Set());
      mutate();
    } catch (e) {
      setNotice({
        kind: "error",
        text: `Couldn't reject: ${e instanceof Error ? e.message : "unknown error"}`,
      });
    } finally {
      setRejecting(false);
    }
  }

  function showAwaitingOnly() {
    setPipelineSel(new Set(["awaiting_approval"]));
    setPage(0);
  }

  function exportCsv() {
    const cols = COL_DEFS.filter(
      (c) => c.id !== "select" && c.id !== "link" && visible[c.id]
    );
    const header = cols.map((c) => c.label).join(",");
    const lines = filtered.map((l) =>
      cols
        .map((c) => {
          const key = c.id as keyof AdminLead;
          const v = l[key];
          const s = v == null ? "" : String(v).replaceAll('"', '""');
          return `"${s}"`;
        })
        .join(",")
    );
    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `convergeo-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const allPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));

  function toggleSelectPage() {
    if (allPageSelected) {
      setSelected((prev) => {
        const n = new Set(prev);
        for (const r of pageRows) n.delete(r.id);
        return n;
      });
    } else {
      setSelected((prev) => {
        const n = new Set(prev);
        for (const r of pageRows) n.add(r.id);
        return n;
      });
    }
  }

  function toggleRow(id: number) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="secondary" size="sm" onClick={() => setShowCols((v) => !v)}>
            <Columns3 className="h-3.5 w-3.5 mr-1" />
            Columns
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5 mr-1" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => bulkPatch("skipped")}
          >
            Mark skipped ({selected.size})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={selected.size === 0}
            onClick={() => bulkPatch("awaiting_approval")}
          >
            Reset to awaiting ({selected.size})
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={awaitingSelected.length === 0}
            onClick={() => setApproveOpen(true)}
          >
            Approve &amp; send ({awaitingSelected.length})
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={awaitingSelected.length === 0}
            loading={rejecting}
            onClick={rejectSelected}
          >
            Reject ({awaitingSelected.length})
          </Button>
          <Button variant="tertiary" size="sm" onClick={showAwaitingOnly}>
            Show awaiting approval only
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
              placeholder="Search name, summary, sector, city…"
              className="h-9 w-72 max-w-full pl-8 pr-3 rounded-lg bg-surface border border-line text-sm placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/60 focus:border-transparent"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={() => mutate()} aria-label="Refresh">
            <RotateCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm",
            notice.kind === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
              : "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
          )}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            className="text-xs underline shrink-0"
            onClick={() => setNotice(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <ApproveLeadsDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        leads={selectedLeads}
        onDone={(text) => {
          setNotice({ kind: "ok", text });
          setSelected(new Set());
          mutate();
        }}
      />

      {showCols && (
        <Card padding="md" className="flex flex-wrap gap-3">
          {COL_DEFS.filter((c) => c.id !== "select" && c.id !== "link").map((c) => (
            <label key={c.id} className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={visible[c.id] ?? false}
                onChange={(e) =>
                  setVisible((v) => ({ ...v, [c.id]: e.target.checked }))
                }
              />
              {c.label}
            </label>
          ))}
        </Card>
      )}

      {/* Filters */}
      <div className="space-y-2">
        <p className="text-[11px] uppercase tracking-wider text-muted font-medium">Pipeline</p>
        <div className="flex flex-wrap gap-1.5">
          {PIPELINE_OPTIONS.map((id) => {
            const count = leads.filter((l) => l.pipeline_status === id).length;
            const narrowed = pipelineSel.size > 0;
            const picked = pipelineSel.has(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => togglePipeline(id)}
                className={cn(
                  "rounded-full text-xs font-medium px-2.5 py-1 border transition-colors",
                  !narrowed && "bg-elevated text-muted border-line hover:border-strong",
                  narrowed &&
                    picked &&
                    "bg-convergeo-orange text-white border-convergeo-orange",
                  narrowed && !picked && "opacity-45 border-line bg-surface text-subtle"
                )}
              >
                {humanize(id)}{" "}
                <span className="tabular-nums opacity-80">{count}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="text-xs text-convergeo-orange underline px-2"
            onClick={() => {
              setPipelineSel(new Set());
              setPage(0);
            }}
          >
            Clear pipeline filter
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-muted shrink-0 w-14">Source</span>
          {sourceOptionsSorted.map((id) => {
            const picked = sourceSel.has(id);
            const narrowed = sourceSel.size > 0;
            const label = SOURCE_LABELS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => toggleSource(id)}
                className={cn(
                  "rounded-full text-xs font-medium px-2.5 py-1 border transition-colors",
                  !narrowed &&
                    (id === "smartsaver"
                      ? "bg-convergeo-orange/15 text-convergeo-orange border-convergeo-orange/30 hover:border-convergeo-orange/60"
                      : "bg-elevated text-muted border-line hover:border-strong"),
                  narrowed &&
                    picked &&
                    "bg-convergeo-orange text-white border-convergeo-orange",
                  narrowed && !picked && "opacity-45 border-line bg-surface text-subtle"
                )}
              >
                {label}{" "}
                <span className="tabular-nums opacity-80">({sourceCounts[id]})</span>
              </button>
            );
          })}
          {sourceSel.size > 0 && (
            <button
              type="button"
              className="text-xs text-convergeo-orange underline px-2"
              onClick={() => {
                setSourceSel(new Set());
                setPage(0);
              }}
            >
              Clear source filter
            </button>
          )}
        </div>

        {sectors.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-start">
            <span className="text-[11px] text-muted shrink-0 mt-1 w-14">Sector</span>
            <div className="flex flex-wrap gap-1">
              {sectors.slice(0, 24).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => toggleSetTag(setSectorSel, sec)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] border",
                    sectorSel.has(sec)
                      ? "border-convergeo-orange bg-convergeo-orange/10"
                      : "border-line bg-elevated"
                  )}
                >
                  {humanize(sec)}
                </button>
              ))}
            </div>
          </div>
        )}

        {cities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-start">
            <span className="text-[11px] text-muted shrink-0 mt-1 w-14">City</span>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {cities.slice(0, 36).map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleSetTag(setCitySel, city)}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] border",
                    citySel.has(city)
                      ? "border-convergeo-orange bg-convergeo-orange/10"
                      : "border-line bg-elevated"
                  )}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-muted">Verification</span>
          {verOpts.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => toggleSetTag(setVerSel, v)}
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] border",
                verSel.has(v)
                  ? "border-convergeo-orange bg-convergeo-orange/10"
                  : "border-line bg-elevated"
              )}
            >
              {humanize(v)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setBouncedOnly((v) => !v);
              setPage(0);
            }}
            title="Invalid email verification AND no email on file — needs replacement"
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] border inline-flex items-center gap-1",
              bouncedOnly
                ? "border-convergeo-red bg-convergeo-red/10 text-convergeo-red"
                : "border-line bg-elevated text-muted hover:text-convergeo-red"
            )}
          >
            <AlertTriangle className="h-3 w-3" />
            Bounced{" "}
            <span className="tabular-nums opacity-80">{bouncedCount}</span>
          </button>
        </div>

        {priorityOpts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] text-muted">Priority</span>
            {priorityOpts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => toggleSetTag(setPrioritySel, p)}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] border",
                  prioritySel.has(p)
                    ? "border-convergeo-orange bg-convergeo-orange/10"
                    : "border-line bg-elevated"
                )}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      <Card padding="none" className="overflow-hidden">
        {error && (
          <div className="p-4 text-sm text-red-600 dark:text-red-400">
            Couldn&apos;t load leads: {String(error.message ?? error)}.
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-elevated border-b border-line text-left text-[11px] uppercase tracking-wider text-muted">
              <tr>
                {visible.select !== false && (
                  <th className="px-3 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectPage}
                      aria-label="Select page"
                    />
                  </th>
                )}
                {visible.id && (
                  <ThSort label="ID" k="id" sortKey={sortKey} dir={sortDir} onClick={toggleSort} className="w-16" />
                )}
                {visible.company_name && (
                  <ThSort
                    label="Company"
                    k="company_name"
                    sortKey={sortKey}
                    dir={sortDir}
                    onClick={toggleSort}
                  />
                )}
                {visible.source && <th className="px-4 py-3 font-medium w-28">Source</th>}
                {visible.sector && (
                  <ThSort label="Sector" k="sector" sortKey={sortKey} dir={sortDir} onClick={toggleSort} />
                )}
                {visible.primary_city && (
                  <ThSort
                    label="City"
                    k="primary_city"
                    sortKey={sortKey}
                    dir={sortDir}
                    onClick={toggleSort}
                  />
                )}
                {visible.contact_email && <th className="px-4 py-3 font-medium">Email</th>}
                {visible.digital_score && (
                  <ThSort
                    label="Score"
                    k="digital_score"
                    sortKey={sortKey}
                    dir={sortDir}
                    onClick={toggleSort}
                    className="w-20"
                  />
                )}
                {visible.pipeline_status && (
                  <ThSort
                    label="Status"
                    k="pipeline_status"
                    sortKey={sortKey}
                    dir={sortDir}
                    onClick={toggleSort}
                    className="w-40"
                  />
                )}
                {visible.email_verification_status && (
                  <ThSort
                    label="Email check"
                    k="email_verification_status"
                    sortKey={sortKey}
                    dir={sortDir}
                    onClick={toggleSort}
                  />
                )}
                {visible.priority && <th className="px-4 py-3 font-medium">Priority</th>}
                {visible.link && <th className="px-4 py-3 font-medium w-24 text-right">Link</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    {Array.from({ length: COL_DEFS.length }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-3 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={COL_DEFS.length} className="text-center py-16 text-muted">
                    No leads match the current filter.
                  </td>
                </tr>
              ) : (
                pageRows.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => setOpenLeadId(l.id)}
                    className="border-b border-line last:border-b-0 hover:bg-elevated cursor-pointer transition-colors"
                  >
                    {visible.select !== false && (
                      <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selected.has(l.id)}
                          onChange={() => toggleRow(l.id)}
                          aria-label={`Select ${l.company_name}`}
                        />
                      </td>
                    )}
                    {visible.id && (
                      <td className="px-4 py-3 tabular-nums text-muted">{l.id}</td>
                    )}
                    {visible.company_name && (
                      <td className="px-4 py-3 font-medium text-ink">
                        <div>{l.company_name || "—"}</div>
                        {l.trading_name && (
                          <div className="text-[11px] text-muted font-normal">{l.trading_name}</div>
                        )}
                      </td>
                    )}
                    {visible.source && (
                      <td className="px-4 py-3">
                        {(() => {
                          const src = detectLeadSource(l.lead_source, l.lead_key);
                          return (
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium border",
                                src === "manual"
                                  ? "border-convergeo-orange/40 bg-convergeo-orange/10 text-convergeo-orange"
                                  : src === "smartsaver"
                                    ? "border-convergeo-orange/40 bg-convergeo-orange/15 text-convergeo-orange"
                                  : "border-line bg-elevated text-muted"
                              )}
                            >
                              {src === "manual"
                                ? "Manual"
                                : src === "smartsaver"
                                  ? "Smartsaver"
                                  : "Yellow Pages"}
                            </span>
                          );
                        })()}
                      </td>
                    )}
                    {visible.sector && (
                      <td className="px-4 py-3 text-muted">{humanize(l.sector || "")}</td>
                    )}
                    {visible.primary_city && (
                      <td className="px-4 py-3 text-muted">{l.primary_city || "—"}</td>
                    )}
                    {visible.contact_email && (
                      <td className="px-4 py-3 text-muted truncate max-w-[200px]">
                        {l.contact_email || "—"}
                      </td>
                    )}
                    {visible.digital_score && (
                      <td className="px-4 py-3 tabular-nums">
                        {typeof l.digital_score === "number" ? (
                          <span
                            className={cn(
                              "inline-flex items-center justify-center rounded-md px-2 py-0.5 font-medium text-xs tabular-nums",
                              l.digital_score >= 60
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : l.digital_score >= 30
                                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                  : "bg-red-500/10 text-red-700 dark:text-red-300"
                            )}
                          >
                            {l.digital_score}
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    )}
                    {visible.pipeline_status && (
                      <td className="px-4 py-3">
                        <Badge variant={pipelineVariant(l.pipeline_status)} dot>
                          {humanize(l.pipeline_status || "—")}
                        </Badge>
                      </td>
                    )}
                    {visible.email_verification_status && (
                      <td className="px-4 py-3">
                        <Badge variant={verificationVariant(l.email_verification_status)} size="sm">
                          {humanize(l.email_verification_status || "—")}
                        </Badge>
                      </td>
                    )}
                    {visible.priority && (
                      <td className="px-4 py-3 text-muted text-xs">{l.priority ?? "—"}</td>
                    )}
                    {visible.link && (
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditLeadId(l.id);
                            }}
                            title={`Edit ${l.company_name || "lead"}`}
                            aria-label={`Edit ${l.company_name || "lead"}`}
                            className="inline-flex items-center gap-1 text-muted hover:text-convergeo-orange text-xs transition-colors"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <a
                            href={`/lead/${l.access_token}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-convergeo-orange hover:underline text-xs"
                          >
                            view <ExternalLink className="h-3 w-3" />
                          </a>
                        </span>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && filtered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-line text-xs text-muted bg-elevated/40">
            <div>
              Showing{" "}
              <span className="text-ink font-medium tabular-nums">
                {safePage * PAGE_SIZE + 1}–
                {Math.min(filtered.length, (safePage + 1) * PAGE_SIZE)}
              </span>{" "}
              of <span className="text-ink font-medium tabular-nums">{filtered.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="tabular-nums">
                {safePage + 1} / {pageCount}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage >= pageCount - 1}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <LeadDetailSheet
        leadId={openLeadId}
        open={openLeadId !== null}
        onClose={() => setOpenLeadId(null)}
        onEdit={(id) => setEditLeadId(id)}
        onChanged={(text) => {
          setNotice({ kind: "ok", text });
          setSelected(new Set());
          mutate();
        }}
      />

      <EditLeadModal
        leadId={editLeadId}
        open={editLeadId !== null}
        onClose={() => setEditLeadId(null)}
        onSaved={() => mutate()}
      />
    </div>
  );
}

function ThSort({
  label,
  k,
  sortKey,
  dir,
  onClick,
  className,
}: {
  label: string;
  k: SortKey;
  sortKey: SortKey;
  dir: SortDir;
  onClick: (k: SortKey) => void;
  className?: string;
}) {
  const active = sortKey === k;
  return (
    <th className={cn("px-4 py-3 font-medium", className)}>
      <button
        type="button"
        onClick={() => onClick(k)}
        className={cn(
          "inline-flex items-center gap-1 transition-colors",
          active ? "text-ink" : "hover:text-ink"
        )}
      >
        {label}
        <ArrowUpDown
          className={cn(
            "h-3 w-3 transition-transform",
            active && (dir === "asc" ? "rotate-180" : "rotate-0"),
            !active && "opacity-50"
          )}
          aria-hidden
        />
      </button>
    </th>
  );
}
