"use client";

import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SheetOverlay } from "@/components/ui/Sheet";
import { cn } from "@/lib/utils";
import {
  approveResultMessage,
  type ApproveAction,
  type ApproveResponse,
} from "@/lib/approve-leads";

export type ApproveCandidate = {
  id: number;
  name: string;
  /** Current pipeline_status of the lead. */
  status: string | null;
};

const MAX_NAMES = 10;

/**
 * Confirmation dialog for "Approve & send". Nothing is sent until the owner
 * explicitly clicks the confirm button. Only awaiting_approval leads are
 * submitted; the rest are counted as ignored.
 */
export function ApproveLeadsDialog({
  open,
  onOpenChange,
  leads,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leads: ApproveCandidate[];
  onDone: (message: string, response: ApproveResponse) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligible = leads.filter((l) => l.status === "awaiting_approval");
  const ignored = leads.length - eligible.length;
  const shown = eligible.slice(0, MAX_NAMES);
  const more = eligible.length - shown.length;

  async function confirm() {
    if (eligible.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/leads/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ids: eligible.map((l) => l.id), action: "approve" }),
      });
      const json = await r.json().catch(() => null);
      if (!r.ok || !json) {
        throw new Error(json?.error || `HTTP ${r.status}`);
      }
      const res = json as ApproveResponse;
      onDone(approveResultMessage("approve", res), res);
      setBusy(false);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => {
        if (busy) return;
        setError(null);
        onOpenChange(o);
      }}>
      <DialogPrimitive.Portal>
        <SheetOverlay className="z-[60]" />
        <DialogPrimitive.Content
          className={cn(
            "fixed z-[60] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
            "w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto",
            "rounded-xl border border-line bg-canvas p-5 shadow-elevated focus:outline-none"
          )}
        >
          <DialogPrimitive.Title className="text-lg font-semibold tracking-tight text-ink pr-8">
            Approve &amp; send to {eligible.length} {eligible.length === 1 ? "business" : "businesses"}?
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-2 text-sm text-ink">
            This will queue outreach to {eligible.length} real{" "}
            {eligible.length === 1 ? "business" : "businesses"}. Messages are sent by your n8n
            outreach workflow.
          </DialogPrimitive.Description>

          {eligible.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-ink rounded-lg border border-line bg-surface p-3">
              {shown.map((l) => (
                <li key={l.id} className="truncate">
                  {l.name}
                </li>
              ))}
              {more > 0 && <li className="text-muted">…and {more} more</li>}
            </ul>
          )}

          {ignored > 0 && (
            <p className="mt-3 text-xs text-muted">
              {ignored} selected {ignored === 1 ? "lead is" : "leads are"} not awaiting approval and
              will be ignored.
            </p>
          )}
          {eligible.length === 0 && (
            <p className="mt-3 text-sm text-red-600 dark:text-red-400">
              None of the selected leads are awaiting approval.
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
              Couldn&apos;t approve: {error}
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <DialogPrimitive.Close asChild>
              <Button variant="secondary" size="md" disabled={busy}>
                Cancel
              </Button>
            </DialogPrimitive.Close>
            <Button
              variant="primary"
              size="md"
              onClick={confirm}
              loading={busy}
              disabled={eligible.length === 0}
            >
              Approve &amp; send {eligible.length}
            </Button>
          </div>

          <DialogPrimitive.Close
            className="absolute top-3 right-3 h-8 w-8 inline-flex items-center justify-center rounded-md text-muted hover:text-ink hover:bg-elevated transition-colors"
            aria-label="Close"
            disabled={busy}
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Reject has no confirmation (it only marks leads skipped, reversible via "Reset to awaiting"). */
export async function rejectLeads(ids: number[]): Promise<{ message: string; response: ApproveResponse }> {
  const r = await fetch("/api/admin/leads/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ ids, action: "reject" }),
  });
  const json = await r.json().catch(() => null);
  if (!r.ok || !json) throw new Error(json?.error || `HTTP ${r.status}`);
  const response = json as ApproveResponse;
  return { message: approveResultMessage("reject", response), response };
}
