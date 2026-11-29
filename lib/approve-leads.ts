/** Shared types + copy for the "Approve & send" flow (API route and UI). */

export type WebhookStatus = "sent" | "failed" | "not_configured";

export type ApproveAction = "approve" | "reject";

export type ApproveResponse = {
  approved?: number;
  rejected?: number;
  changedIds: number[];
  skippedIds: number[];
  webhookStatus: WebhookStatus;
};

/** Plain-English result line shown after a successful approve/reject. */
export function approveResultMessage(action: ApproveAction, r: ApproveResponse): string {
  const n = r.changedIds.length;
  const skipped = r.skippedIds.length;
  const skippedNote = skipped > 0 ? ` ${skipped} ignored (no longer awaiting approval).` : "";
  if (action === "reject") {
    return n === 0
      ? `Nothing rejected: none of the selected leads were awaiting approval.${skippedNote}`
      : `Rejected ${n} lead${n === 1 ? "" : "s"} (marked skipped).${skippedNote}`;
  }
  if (n === 0) {
    return `Nothing approved: none of the selected leads were awaiting approval.${skippedNote}`;
  }
  const head = `Approved ${n} lead${n === 1 ? "" : "s"}.`;
  switch (r.webhookStatus) {
    case "sent":
      return `${head} Queued — n8n notified.${skippedNote}`;
    case "failed":
      return `${head} Approved, but n8n wasn't notified: check N8N_APPROVE_WEBHOOK_URL.${skippedNote}`;
    default:
      return `${head} Approved, but n8n wasn't notified: N8N_APPROVE_WEBHOOK_URL is not set.${skippedNote}`;
  }
}
