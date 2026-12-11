import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { stateAfterEdit } from "@/lib/prospects/drafts";
import { ADMIN_ACTOR, isOptedOut, logEvent } from "@/lib/prospects/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH { action: "edit"|"approve"|"reject", body?, subject? }. Editing drops approval. */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string; draftId: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id: ids, draftId: dids } = await ctx.params;
    const id = Number(ids), draftId = Number(dids);
    const b = await req.json().catch(() => null);
    if (!Number.isInteger(id) || !Number.isInteger(draftId) || !b) return NextResponse.json({ error: "bad request" }, { status: 400 });
    const sb = getServiceClient();
    const d = await sb.from("prospect_drafts").select("*").eq("id", draftId).eq("prospect_id", id).maybeSingle();
    if (d.error) return apiErrorResponse(d.error);
    if (!d.data) return NextResponse.json({ error: "not found" }, { status: 404 });
    const now = new Date().toISOString();
    let patch: Record<string, unknown>;
    if (b.action === "edit") {
      if (typeof b.body !== "string" || !b.body.trim() || b.body.length > 4000) return NextResponse.json({ error: "body required (max 4000)" }, { status: 400 });
      patch = { body: b.body, state: stateAfterEdit(d.data.state), approved_at: null, approved_by: null, updated_at: now };
      if (d.data.channel === "email" && typeof b.subject === "string") patch.subject = b.subject.slice(0, 200);
    } else if (b.action === "approve") {
      const p = await sb.from("vendor_prospects").select("status,business_email,whatsapp,business_phone").eq("id", id).single();
      if (p.error) return apiErrorResponse(p.error);
      if (p.data.status === "do_not_contact" || p.data.status === "wrong_number" || (await isOptedOut(p.data))) {
        return NextResponse.json({ error: "Cannot approve: do not contact / opted out / wrong number" }, { status: 409 });
      }
      if (d.data.state === "used") return NextResponse.json({ error: "already used" }, { status: 409 });
      patch = { state: "approved", approved_at: now, approved_by: ADMIN_ACTOR, updated_at: now };
      await logEvent(id, "draft_approved", { detail: `draft ${draftId} (${d.data.channel})` });
    } else if (b.action === "reject") {
      patch = { state: "rejected", approved_at: null, approved_by: null, updated_at: now };
    } else return NextResponse.json({ error: "action must be edit, approve or reject" }, { status: 400 });
    const up = await sb.from("prospect_drafts").update(patch).eq("id", draftId).select("*").single();
    if (up.error) return apiErrorResponse(up.error);
    return NextResponse.json({ draft: up.data });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
