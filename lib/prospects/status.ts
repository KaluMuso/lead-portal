/** Vendor-prospect statuses and next-step rules. Pure; no imports. */

export const PROSPECT_STATUSES = [
  "new",
  "visit_booked",
  "send_info",
  "call_back",
  "no_answer",
  "wrong_number",
  "not_now",
  "do_not_contact",
  "onboarding",
] as const;
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number];

export const PROSPECT_STATUS_LABELS: Record<ProspectStatus, string> = {
  new: "New",
  visit_booked: "Visit booked",
  send_info: "Send info",
  call_back: "Call back",
  no_answer: "No answer",
  wrong_number: "Wrong number",
  not_now: "Not now",
  do_not_contact: "Do not contact",
  onboarding: "Onboarding",
};

/** Statuses that never appear on the daily due list. */
export const TERMINAL_STATUSES: readonly ProspectStatus[] = ["wrong_number", "do_not_contact", "onboarding"];

/** Statuses that block any outreach (WhatsApp/email). */
export const NO_OUTREACH_STATUSES: readonly ProspectStatus[] = ["wrong_number", "do_not_contact"];

export const MAX_NO_ANSWER_TRIES = 3;

const DAY_MS = 86_400_000;

/** Today's date in Africa/Lusaka (UTC+2, no DST) as YYYY-MM-DD. */
export function lusakaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 2 * 3_600_000).toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Suggested next-step date for a newly set status (editable by the user). null = none. */
export function suggestNextStep(status: ProspectStatus, today: string, visitDate?: string): string | null {
  switch (status) {
    case "call_back":
      return addDays(today, 2);
    case "no_answer":
      return addDays(today, 1);
    case "send_info":
      return addDays(today, 1);
    case "visit_booked":
      return visitDate ?? null;
    case "not_now":
      return addDays(today, 30);
    default:
      return null;
  }
}

/** `do_not_contact` is sticky: only an explicit reinstate may leave it. */
export function canChangeStatus(from: ProspectStatus, to: ProspectStatus, reinstate = false): boolean {
  if (from === to) return true;
  if (from === "do_not_contact" && !reinstate) return false;
  return true;
}

export type DueFields = { status: string; next_step_at: string | null };

/** Due = has a next-step date on or before today and is not terminal. */
export function isDue(p: DueFields, today: string): boolean {
  if (!p.next_step_at) return false;
  if ((TERMINAL_STATUSES as readonly string[]).includes(p.status)) return false;
  return p.next_step_at <= today;
}

/** Overdue first (oldest date first), then by shortlist rank, then by id. */
export function sortDue<T extends DueFields & { shortlist_rank?: number | null; id: number }>(rows: T[], today: string): T[] {
  return rows
    .filter((r) => isDue(r, today))
    .sort(
      (a, b) =>
        (a.next_step_at as string).localeCompare(b.next_step_at as string) ||
        (a.shortlist_rank ?? 1e9) - (b.shortlist_rank ?? 1e9) ||
        a.id - b.id
    );
}
