/**
 * Single source of truth for `company_cold_leads.pipeline_status`.
 * Every admin route that counts "sent", "replied" etc. must use these helpers
 * so the dashboards cannot disagree with each other.
 */

/** Statuses in rough pipeline order (happy path first, then side exits). */
export const PIPELINE_STATUSES = [
  "new",
  "awaiting_approval",
  "approved",
  "pending_recheck",
  "sent",
  "replied",
  "meeting_booked",
  "won",
  "skipped",
  "unsubscribed",
  "bounced",
] as const;

export type PipelineStatus = (typeof PIPELINE_STATUSES)[number];

export const PIPELINE_STATUS_LABELS: Record<PipelineStatus, string> = {
  new: "New",
  awaiting_approval: "Awaiting approval",
  approved: "Approved",
  pending_recheck: "Pending recheck",
  sent: "Sent",
  replied: "Replied",
  meeting_booked: "Meeting booked",
  won: "Won",
  skipped: "Skipped",
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
};

export function pipelineStatusLabel(status: string | null | undefined): string {
  const s = status || "new";
  return (PIPELINE_STATUS_LABELS as Record<string, string>)[s] ?? s.replace(/_/g, " ");
}

/**
 * Statuses that mean an outreach message actually went out.
 * Unsubscribed and bounced leads were sent to (that is how they could unsubscribe
 * or bounce), so they count.
 */
export const OUTREACH_SENT_STATUSES: readonly string[] = [
  "sent",
  "replied",
  "meeting_booked",
  "won",
  "unsubscribed",
  "bounced",
];

/** Statuses that mean the prospect replied (or progressed beyond a reply). */
export const REPLIED_STATUSES: readonly string[] = ["replied", "meeting_booked", "won"];

/** Statuses that are past the approval gate (approved, or already sent). */
export const APPROVED_OR_SENT_STATUSES: readonly string[] = ["approved", ...OUTREACH_SENT_STATUSES];

type StatusFields = {
  pipeline_status: string | null;
  replied_at?: string | null;
  meeting_booked_at?: string | null;
};

export function isOutreachSent(l: Pick<StatusFields, "pipeline_status">): boolean {
  return OUTREACH_SENT_STATUSES.includes(l.pipeline_status || "");
}

export function isApprovedOrSent(l: Pick<StatusFields, "pipeline_status">): boolean {
  return APPROVED_OR_SENT_STATUSES.includes(l.pipeline_status || "");
}

export function hasReplied(l: StatusFields): boolean {
  if (l.replied_at) return true;
  return REPLIED_STATUSES.includes(l.pipeline_status || "");
}

export function hasMeetingBooked(l: StatusFields): boolean {
  if (l.meeting_booked_at) return true;
  return l.pipeline_status === "meeting_booked" || l.pipeline_status === "won";
}
