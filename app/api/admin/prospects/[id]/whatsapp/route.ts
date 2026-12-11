import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { buildWhatsAppLink, whatsappBlockReason } from "@/lib/prospects/whatsapp";
import { isOptedOut, logEvent } from "@/lib/prospects/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { draftId } -> returns a wa.me click-to-chat link for ONE prospect and logs that it was opened.
 * Nothing is sent: the human presses send in WhatsApp. Gates are re-checked server-side.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const id = Number((await ctx.params).id);
    const b = await req.json().catch(() => null);
    const draftId = Number(b?.draftId);
    if (!Number.isInteger(id) || !Number.isInteger(draftId)) return NextResponse.json({ error: "bad request" }, { status: 400 });
    const sb = getServiceClient();
    const [p, d] = await Promise.all([
      sb.from("vendor_prospects").select("status,hold_note,whatsapp,business_phone,business_email").eq("id", id).maybeSingle(),
      sb.from("prospect_drafts").select("body,state,channel").eq("id", draftId).eq("prospect_id", id).maybeSingle(),
    ]);
    if (p.error || d.error) return apiErrorResponse(p.error ?? d.error);
    if (!p.data || !d.data || d.data.channel !== "whatsapp") return NextResponse.json({ error: "not found" }, { status: 404 });
    const gate = { ...p.data, draftApproved: d.data.state === "approved", optedOut: await isOptedOut(p.data) };
    const reason = whatsappBlockReason(gate);
    if (reason) return NextResponse.json({ error: reason }, { status: 409 });
    const link = buildWhatsAppLink(gate, d.data.body);
    if (!link) return NextResponse.json({ error: "no link" }, { status: 409 });
    await logEvent(id, "whatsapp_opened", { detail: `draft ${draftId}` });
    await sb.from("vendor_prospects").update({ last_contacted_at: new Date().toISOString() }).eq("id", id);
    return NextResponse.json({ link });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
