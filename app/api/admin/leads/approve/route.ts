import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import type { WebhookStatus } from "@/lib/approve-leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IDS = 100;

/**
 * Approve or reject leads that are currently `awaiting_approval`.
 * Leads in any other status are never touched; they come back in `skippedIds`.
 * Approving optionally pings the n8n outreach workflow (N8N_APPROVE_WEBHOOK_URL).
 * A webhook failure never rolls back the approval.
 */
export async function POST(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const action = body?.action as unknown;
  const rawIds = body?.ids as unknown;

  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "action must be approve or reject" }, { status: 400 });
  }
  if (!Array.isArray(rawIds) || rawIds.length === 0) {
    return NextResponse.json({ error: "ids array required" }, { status: 400 });
  }
  if (rawIds.length > MAX_IDS) {
    return NextResponse.json({ error: `Too many ids (max ${MAX_IDS})` }, { status: 400 });
  }
  if (!rawIds.every((v) => typeof v === "number" && Number.isSafeInteger(v) && v > 0)) {
    return NextResponse.json({ error: "ids must be positive integers" }, { status: 400 });
  }
  const ids = Array.from(new Set(rawIds as number[]));

  try {
    const sb = getServiceClient();
    const { data, error } = await sb
      .from("company_cold_leads")
      .update({ pipeline_status: action === "approve" ? "approved" : "skipped" })
      .in("id", ids)
      .eq("pipeline_status", "awaiting_approval")
      .select("id");

    if (error) {
      console.error("lead approve update failed", error.message);
      return apiErrorResponse(error);
    }

    const changedIds = (data ?? []).map((r) => r.id as number);
    const changed = new Set(changedIds);
    const skippedIds = ids.filter((id) => !changed.has(id));

    if (action === "reject") {
      return NextResponse.json({
        rejected: changedIds.length,
        changedIds,
        skippedIds,
        webhookStatus: "not_configured" satisfies WebhookStatus,
      });
    }

    const approvedAt = new Date().toISOString();
    let webhookStatus: WebhookStatus = "not_configured";
    const webhook = process.env.N8N_APPROVE_WEBHOOK_URL;
    if (webhook && changedIds.length > 0) {
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (process.env.N8N_WEBHOOK_SECRET) {
          headers["X-Webhook-Secret"] = process.env.N8N_WEBHOOK_SECRET;
        }
        const res = await fetch(webhook, {
          method: "POST",
          headers,
          body: JSON.stringify({ event: "leads_approved", ids: changedIds, approved_at: approvedAt }),
          signal: AbortSignal.timeout(8000),
        });
        webhookStatus = res.ok ? "sent" : "failed";
        if (!res.ok) console.error("lead approve webhook returned", res.status);
      } catch (e) {
        console.error("lead approve webhook failed", e instanceof Error ? e.message : e);
        webhookStatus = "failed";
      }
    }

    return NextResponse.json({
      approved: changedIds.length,
      changedIds,
      skippedIds,
      webhookStatus,
    });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
