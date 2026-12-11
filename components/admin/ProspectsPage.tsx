"use client";

import useSWR from "swr";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { PROSPECT_STATUSES, PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/lib/prospects/status";
import { isDefaultHidden } from "@/lib/prospects/import";
import { TEMPLATE_KEYS } from "@/lib/prospects/drafts";
import { whatsappBlockReason } from "@/lib/prospects/whatsapp";
import { emailBlockReason } from "@/lib/prospects/unsubscribe";

type Draft = { id: number; channel: "whatsapp" | "email"; template_key: string | null; subject: string | null; body: string; state: string };
type Prospect = {
  id: number; company_name: string; trading_name: string | null; sector: string | null; area: string | null; landmark: string | null;
  business_phone: string | null; whatsapp: string | null; business_email: string | null; email_source_url: string | null;
  facebook_url: string | null; instagram_url: string | null; website: string | null; google_maps_url: string | null;
  confidence: string | null; review_flags: string[]; notes: string | null; shortlist_rank: number | null; hold_note: string | null;
  status: ProspectStatus; next_step_at: string | null; next_step_note: string | null; prospect_drafts: Draft[];
};
type Resp = { prospects: Prospect[]; campaigns: { id: number; name: string }[]; today: string; dueCount: number };
type Preview = { preview: boolean; new: number; updated: number; skipped: number; skippedByReason: Record<string, number>; duplicatesInFile: number; holds: number };

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};
async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}
const cell = "w-full bg-elevated border border-line rounded-md px-2 py-1.5 text-xs text-ink";

export function ProspectsPage() {
  const [tab, setTab] = useState<"due" | "all" | "import" | "summary">("due");
  const [campaign, setCampaign] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const qs = new URLSearchParams({ view: tab === "all" ? "all" : "due" });
  if (campaign) qs.set("campaign", campaign);
  if (status && tab === "all") qs.set("status", status);
  if (q && tab === "all") qs.set("q", q);
  const list = useSWR<Resp>(tab === "import" || tab === "summary" ? null : `/api/admin/prospects?${qs}`, fetcher, { revalidateOnFocus: false });
  const camps = useSWR<Resp>(`/api/admin/prospects?view=due&campaign=0`, fetcher, { revalidateOnFocus: false });
  const rows = (list.data?.prospects ?? []).filter((p) => showHidden || !isDefaultHidden(p.review_flags ?? []));
  const hiddenCount = (list.data?.prospects ?? []).length - rows.length;
  const run = async (fn: () => Promise<unknown>) => {
    try { setMsg(null); await fn(); await list.mutate(); } catch (e) { setMsg((e as Error).message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["due", "all", "import", "summary"] as const).map((t) => (
          <Button key={t} size="sm" variant={tab === t ? "primary" : "secondary"} onClick={() => setTab(t)}>
            {t === "due" ? `Due today${list.data ? ` (${list.data.dueCount})` : ""}` : t === "all" ? "All prospects" : t === "import" ? "Import CSV" : "Monday summary"}
          </Button>
        ))}
        <select className={cn(cell, "!w-auto")} value={campaign} onChange={(e) => setCampaign(e.target.value)} aria-label="Campaign">
          <option value="">All campaigns</option>
          {(camps.data?.campaigns ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      {msg && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</div>}

      {tab === "import" && <ImportPanel onDone={() => { camps.mutate(); setTab("all"); }} />}
      {tab === "summary" && <SummaryPanel campaign={campaign} />}

      {(tab === "due" || tab === "all") && (
        <>
          {tab === "all" && (
            <div className="flex flex-wrap gap-2">
              <select className={cn(cell, "!w-auto")} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
                <option value="">Any status</option>
                {PROSPECT_STATUSES.map((s) => <option key={s} value={s}>{PROSPECT_STATUS_LABELS[s]}</option>)}
              </select>
              <input className={cn(cell, "!w-56")} placeholder="Search name or area" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
            Show chains and off-pilot sectors{hiddenCount > 0 && !showHidden ? ` (${hiddenCount} hidden)` : ""}
          </label>
          {list.isLoading && <p className="text-sm text-muted">Loading…</p>}
          {list.error && <p className="text-sm text-red-600">Could not load prospects. If the prospect tables are not applied yet, this is expected.</p>}
          {!list.isLoading && !list.error && rows.length === 0 && (
            <Card><p className="p-4 text-sm text-muted">{tab === "due" ? "Nothing due today." : "No prospects. Import a CSV first."}</p></Card>
          )}
          <div className="space-y-2">
            {rows.map((p) => (
              <ProspectRow key={p.id} p={p} today={list.data?.today ?? ""} expanded={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} run={run} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ProspectRow({ p, today, expanded, onToggle, run }: { p: Prospect; today: string; expanded: boolean; onToggle: () => void; run: (fn: () => Promise<unknown>) => Promise<void> }) {
  const overdue = p.next_step_at && p.next_step_at < today;
  return (
    <Card>
      <button className="flex w-full items-center gap-3 p-3 text-left" onClick={onToggle} aria-expanded={expanded}>
        {p.shortlist_rank != null && <Badge>#{p.shortlist_rank}</Badge>}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{p.trading_name || p.company_name}</span>
          <span className="block truncate text-xs text-muted">{[p.sector, p.area].filter(Boolean).join(" · ")}</span>
        </span>
        {p.hold_note && <Badge>Hold: {p.hold_note}</Badge>}
        <Badge>{PROSPECT_STATUS_LABELS[p.status]}</Badge>
        <span className={cn("text-xs", overdue ? "text-red-600" : "text-muted")}>{p.next_step_at ?? "no date"}</span>
      </button>
      {expanded && <ProspectDetail p={p} run={run} />}
    </Card>
  );
}

function ProspectDetail({ p, run }: { p: Prospect; run: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [date, setDate] = useState(p.next_step_at ?? "");
  const [note, setNote] = useState(p.next_step_note ?? "");
  const [tpl, setTpl] = useState<string>(TEMPLATE_KEYS[0]);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const locked = p.status === "do_not_contact";
  const base = `/api/admin/prospects/${p.id}`;
  const [src, setSrc] = useState("");
  return (
    <div className="space-y-4 border-t border-line p-3 text-sm">
      <div className="flex flex-wrap gap-1">
        {p.confidence && <Badge>{p.confidence} confidence</Badge>}
        {(p.review_flags ?? []).map((f) => <Badge key={f}>{f}</Badge>)}
      </div>
      <div className="grid gap-1 text-xs text-muted sm:grid-cols-2">
        <span>Phone: {p.business_phone ? <a className="underline" href={`tel:${p.business_phone}`}>{p.business_phone}</a> : "none"}</span>
        <span>WhatsApp: {p.whatsapp ?? "none"}</span>
        <span>Email: {p.business_email ?? "none"} {p.business_email && !p.email_source_url && "(not confirmed as published)"}</span>
        <span>{p.landmark}</span>
        {p.facebook_url && <a className="underline" href={p.facebook_url} target="_blank" rel="noreferrer">Facebook</a>}
        {p.website && <a className="underline" href={p.website} target="_blank" rel="noreferrer">Website</a>}
      </div>
      {p.notes && <p className="text-xs">{p.notes}</p>}
      {p.business_email && !p.email_source_url && (
        <div className="flex items-end gap-2">
          <label className="flex-1 text-xs">Link where this email is published (email stays off until set)
            <input className={cell} placeholder="https://…" value={src} onChange={(e) => setSrc(e.target.value)} />
          </label>
          <Button size="sm" variant="secondary" disabled={!src} onClick={() => run(() => call(base, "PATCH", { email_source_url: src }))}>Confirm published</Button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs">Status
          <select className={cell} value={p.status} disabled={locked} onChange={(e) => run(() => call(base, "PATCH", { status: e.target.value }))}>
            {PROSPECT_STATUSES.map((s) => <option key={s} value={s}>{PROSPECT_STATUS_LABELS[s]}</option>)}
          </select>
        </label>
        <label className="text-xs">Next step date
          <input type="date" className={cell} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="min-w-40 flex-1 text-xs">Note
          <input className={cell} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        </label>
        <Button size="sm" variant="secondary" onClick={() => run(() => call(base, "PATCH", { next_step_at: date || null, next_step_note: note }))}>Save</Button>
        {p.hold_note && <Button size="sm" variant="secondary" onClick={() => run(() => call(base, "PATCH", { clear_hold: true }))}>Clear hold ({p.hold_note})</Button>}
        {locked && <Button size="sm" variant="danger" onClick={() => { if (confirm("Reinstate a Do-not-contact prospect? This is logged.")) run(() => call(base, "PATCH", { status: "new", reinstate: true })); }}>Reinstate</Button>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <select className={cn(cell, "!w-auto")} value={tpl} onChange={(e) => setTpl(e.target.value)} aria-label="Template">
            {TEMPLATE_KEYS.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
          </select>
          <Button size="sm" variant="secondary" disabled={locked} onClick={() => run(() => call(`${base}/drafts`, "POST", { template: tpl }))}>Create draft</Button>
        </div>
        {(p.prospect_drafts ?? []).filter((d) => d.state !== "rejected").map((d) => {
          const approved = d.state === "approved";
          const wa = d.channel === "whatsapp" ? whatsappBlockReason({ status: p.status, hold_note: p.hold_note, draftApproved: approved, whatsapp: p.whatsapp, business_phone: p.business_phone }) : null;
          const em = d.channel === "email" ? emailBlockReason({ status: p.status, hold_note: p.hold_note, business_email: p.business_email, email_source_url: p.email_source_url, draftApproved: approved }) : null;
          const block = d.channel === "whatsapp" ? wa : em;
          return (
            <div key={d.id} className="rounded-md border border-line p-2">
              <div className="mb-1 flex items-center gap-2 text-xs"><Badge>{d.channel}</Badge><Badge>{d.state}</Badge>{d.subject && <span className="text-muted">{d.subject}</span>}</div>
              <textarea className={cn(cell, "min-h-24")} value={edits[d.id] ?? d.body} disabled={d.state === "used"} onChange={(e) => setEdits({ ...edits, [d.id]: e.target.value })} />
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {edits[d.id] !== undefined && edits[d.id] !== d.body && (
                  <Button size="sm" variant="secondary" onClick={() => run(async () => { await call(`${base}/drafts/${d.id}`, "PATCH", { action: "edit", body: edits[d.id] }); setEdits({}); })}>Save edit (needs re-approval)</Button>
                )}
                {d.state === "draft" && <Button size="sm" variant="secondary" onClick={() => run(() => call(`${base}/drafts/${d.id}`, "PATCH", { action: "approve" }))}>Approve</Button>}
                {d.state !== "used" && <Button size="sm" variant="ghost" onClick={() => run(() => call(`${base}/drafts/${d.id}`, "PATCH", { action: "reject" }))}>Discard</Button>}
                {d.channel === "whatsapp" && (
                  <Button size="sm" disabled={!!block} title={block ?? "Opens WhatsApp with this text. You press send."}
                    onClick={() => run(async () => { const r = await call(`${base}/whatsapp`, "POST", { draftId: d.id }); window.open(r.link, "_blank", "noopener"); })}>
                    Open in WhatsApp
                  </Button>
                )}
                {d.channel === "email" && (
                  <Button size="sm" disabled={!!block} title={block ?? "Sends one email now"}
                    onClick={() => { if (confirm(`Send this email to ${p.business_email}?`)) run(() => call(`${base}/email`, "POST", { draftId: d.id })); }}>
                    Send email
                  </Button>
                )}
                {block && <span className="text-xs text-muted">{block}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ImportPanel({ onDone }: { onDone: () => void }) {
  const [campaign, setCampaign] = useState("lusaka-retail-2026-12");
  const [csv, setCsv] = useState("");
  const [pv, setPv] = useState<Preview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async (confirmed: boolean) => {
    setBusy(true); setErr(null);
    try { const r = await call("/api/admin/prospects/import", "POST", { campaign, csv, confirm: confirmed }); if (confirmed) onDone(); else setPv(r); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Card>
      <div className="space-y-3 p-4 text-sm">
        <label className="block text-xs">Campaign<input className={cell} value={campaign} onChange={(e) => { setCampaign(e.target.value); setPv(null); }} /></label>
        <input type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setCsv(await f.text()); setPv(null); } }} />
        <p className="text-xs text-muted">{csv ? `${csv.length.toLocaleString()} characters loaded.` : "Choose master-leads.flagged.csv or top-30-shortlist.csv."} Do-not-contact rows and opted-out numbers are skipped.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={!csv || !campaign || busy} onClick={() => go(false)}>Preview</Button>
          <Button size="sm" disabled={!pv || busy} onClick={() => go(true)}>Import {pv ? `${pv.new} new, update ${pv.updated}` : ""}</Button>
        </div>
        {pv && (
          <ul className="text-xs text-muted">
            <li>New: {pv.new} · Updated: {pv.updated} · Skipped: {pv.skipped} · Duplicates in file: {pv.duplicatesInFile} · Holds (King decides): {pv.holds}</li>
            {Object.entries(pv.skippedByReason).map(([k, n]) => <li key={k}>Skipped {k.replace(/_/g, " ")}: {n}</li>)}
          </ul>
        )}
        {err && <p className="text-xs text-red-600">{err}</p>}
      </div>
    </Card>
  );
}

function SummaryPanel({ campaign }: { campaign: string }) {
  const { data, error } = useSWR<{ text: string }>(`/api/admin/prospects/summary${campaign ? `?campaign=${campaign}` : ""}`, fetcher, { revalidateOnFocus: false });
  return (
    <Card>
      <div className="space-y-2 p-4 text-sm">
        {error && <p className="text-red-600">Could not load the summary.</p>}
        {data && <pre className="whitespace-pre-wrap text-xs">{data.text}</pre>}
        {data && <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(data.text)}>Copy text</Button>}
      </div>
    </Card>
  );
}
