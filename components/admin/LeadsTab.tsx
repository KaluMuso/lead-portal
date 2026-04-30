"use client";

import useSWR from "swr";
import { useMemo, useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink, RotateCw, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge, pipelineVariant, verificationVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { LeadDetailSheet } from "./LeadDetailSheet";
import { cn, humanize } from "@/lib/utils";
import type { AdminLead } from "@/lib/admin-types";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

type SortKey = "id" | "company_name" | "digital_score" | "pipeline_status";
type SortDir = "asc" | "desc";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "awaiting_approval", label: "Awaiting" },
  { id: "approved", label: "Approved" },
  { id: "sent", label: "Sent" },
  { id: "replied", label: "Replied" },
  { id: "skipped", label: "Skipped" },
] as const;

const PAGE_SIZE = 50;

export function LeadsTab() {
  const { data, error, isLoading, mutate } = useSWR<{ leads: AdminLead[] }>(
    "/api/admin/leads",
    fetcher,
    { revalidateOnFocus: false }
  );

  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("id");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);
  const [openLeadId, setOpenLeadId] = useState<number | null>(null);

  const leads = useMemo(() => data?.leads ?? [], [data?.leads]);

  const filtered = useMemo(() => {
    let rows = leads;
    if (statusFilter !== "all") {
      rows = rows.filter((l) => l.pipeline_status === statusFilter);
    }
    if (filter) {
      const q = filter.toLowerCase();
      rows = rows.filter((l) =>
        [l.company_name, l.sector, l.primary_city, l.contact_email, l.pipeline_status]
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
  }, [leads, filter, statusFilter, sortKey, sortDir]);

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

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((s) => {
            const active = statusFilter === s.id;
            const count =
              s.id === "all"
                ? leads.length
                : leads.filter((l) => l.pipeline_status === s.id).length;
            return (
              <button
                key={s.id}
                onClick={() => {
                  setStatusFilter(s.id);
                  setPage(0);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full text-xs font-medium px-3 py-1.5 border transition-colors",
                  active
                    ? "bg-convergeo-orange text-white border-convergeo-orange"
                    : "bg-surface text-muted border-line hover:text-ink hover:border-strong"
                )}
              >
                {s.label}
                <span className={cn("tabular-nums text-[10px]", active ? "text-white/85" : "text-subtle")}>
                  {count}
                </span>
              </button>
            );
          })}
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
              placeholder="Search company, sector, city, email…"
              className="h-9 w-72 max-w-full pl-8 pr-3 rounded-lg bg-surface border border-line text-sm placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/60 focus:border-transparent"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={() => mutate()} aria-label="Refresh">
            <RotateCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Table */}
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
                <ThSort label="ID" k="id" sortKey={sortKey} dir={sortDir} onClick={toggleSort} className="w-16" />
                <ThSort label="Company" k="company_name" sortKey={sortKey} dir={sortDir} onClick={toggleSort} />
                <th className="px-4 py-3 font-medium">Sector</th>
                <th className="px-4 py-3 font-medium">City</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <ThSort label="Score" k="digital_score" sortKey={sortKey} dir={sortDir} onClick={toggleSort} className="w-20" />
                <ThSort
                  label="Status"
                  k="pipeline_status"
                  sortKey={sortKey}
                  dir={sortDir}
                  onClick={toggleSort}
                  className="w-40"
                />
                <th className="px-4 py-3 font-medium">Email check</th>
                <th className="px-4 py-3 font-medium w-24 text-right">Link</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-3 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16 text-muted">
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
                    <td className="px-4 py-3 tabular-nums text-muted">{l.id}</td>
                    <td className="px-4 py-3 font-medium text-ink">{l.company_name || "—"}</td>
                    <td className="px-4 py-3 text-muted">{humanize(l.sector || "")}</td>
                    <td className="px-4 py-3 text-muted">{l.primary_city || "—"}</td>
                    <td className="px-4 py-3 text-muted truncate max-w-[200px]">
                      {l.contact_email || "—"}
                    </td>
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
                    <td className="px-4 py-3">
                      <Badge variant={pipelineVariant(l.pipeline_status)} dot>
                        {humanize(l.pipeline_status || "—")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={verificationVariant(l.email_verification_status)} size="sm">
                        {humanize(l.email_verification_status || "—")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={`/lead/${l.access_token}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-convergeo-orange hover:underline text-xs"
                      >
                        view <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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
