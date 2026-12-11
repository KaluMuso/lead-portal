import { PROSPECT_STATUS_LABELS, TERMINAL_STATUSES, type ProspectStatus } from "./status.ts";

type P = { id: number; company_name: string; trading_name: string | null; status: string; next_step_at: string | null; shortlist_rank: number | null; created_at?: string };
type E = { prospect_id: number; kind: string; to_status: string | null; at: string };

export type Summary = {
  since: string; today: string; total: number; imported: number; visitsBooked: number; onboarding: number;
  whatsappOpened: number; emailsSent: number; optOuts: number; dueToday: number;
  overdue: { id: number; name: string; due: string | null; status: string }[];
  byStatus: Record<string, number>;
};

export function buildSummary(prospects: P[], events: E[], today: string, since: string): Summary & { text: string } {
  const byStatus: Record<string, number> = {};
  for (const p of prospects) byStatus[p.status] = (byStatus[p.status] ?? 0) + 1;
  const count = (kind: string, to?: string) => events.filter((e) => e.kind === kind && (!to || e.to_status === to)).length;
  const overdue = prospects
    .filter((p) => p.next_step_at && p.next_step_at < today && !(TERMINAL_STATUSES as readonly string[]).includes(p.status))
    .sort((a, b) => (a.next_step_at as string).localeCompare(b.next_step_at as string))
    .slice(0, 10);
  const dueToday = prospects.filter((p) => p.next_step_at === today && !(TERMINAL_STATUSES as readonly string[]).includes(p.status)).length;
  const week: Summary = {
    since,
    today,
    total: prospects.length,
    imported: count("import"),
    visitsBooked: count("status_change", "visit_booked"),
    onboarding: count("status_change", "onboarding"),
    whatsappOpened: count("whatsapp_opened"),
    emailsSent: count("email_sent"),
    optOuts: count("unsubscribed") + count("status_change", "do_not_contact"),
    dueToday,
    overdue: overdue.map((p) => ({ id: p.id, name: p.trading_name || p.company_name, due: p.next_step_at, status: p.status })),
    byStatus,
  };
  return { ...week, text: summaryText(week) };
}

export function summaryText(w: Summary): string {
  const lines = [
    `Convergeo vendor prospects, week to ${w.today}`,
    `Total ${w.total} · due today ${w.dueToday} · overdue ${w.overdue.length}`,
    `This week: ${w.visitsBooked} visits booked, ${w.onboarding} to onboarding, ${w.whatsappOpened} WhatsApp chats opened, ${w.emailsSent} emails sent, ${w.optOuts} opt-outs`,
    "By status: " + Object.entries(w.byStatus).map(([s, n]) => `${PROSPECT_STATUS_LABELS[s as ProspectStatus] ?? s} ${n}`).join(", "),
  ];
  if (w.overdue.length) lines.push("Overdue: " + w.overdue.map((o) => `${o.name} (${o.due})`).join("; "));
  return lines.join("\n");
}
