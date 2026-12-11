import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { emailBlockReason, makeUnsubscribeToken } from "@/lib/prospects/unsubscribe";
import { unsubscribeHeaders, withUnsubscribeFooter } from "@/lib/prospects/drafts";
import { isOptedOut, logEvent } from "@/lib/prospects/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { draftId } -> sends ONE approved email to ONE prospect with a published email.
 * Off unless PROSPECT_EMAIL_ENABLED=true. Opt-out is re-checked here (send time).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (process.env.PROSPECT_EMAIL_ENABLED !== "true") return NextResponse.json({ error: "Prospect email is switched off" }, { status: 403 });
    const key = process.env.RESEND_API_KEY, from = process.env.PROSPECT_EMAIL_FROM, secret = process.env.UNSUBSCRIBE_SECRET;
    const origin = process.env.NEXT_PUBLIC_SITE_URL;
    if (!key || !from || !secret || !origin) return NextResponse.json({ error: "Email env not configured" }, { status: 500 });

    const id = Number((await ctx.params).id);
    const b = await req.json().catch(() => null);
    const draftId = Number(b?.draftId);
    if (!Number.isInteger(id) || !Number.isInteger(draftId)) return NextResponse.json({ error: "bad request" }, { status: 400 });
    const sb = getServiceClient();
    const [p, d] = await Promise.all([
      sb.from("vendor_prospects").select("status,hold_note,business_email,email_source_url,whatsapp,business_phone").eq("id", id).maybeSingle(),
      sb.from("prospect_drafts").select("subject,body,state,channel").eq("id", draftId).eq("prospect_id", id).maybeSingle(),
    ]);
    if (p.error || d.error) return apiErrorResponse(p.error ?? d.error);
    if (!p.data || !d.data || d.data.channel !== "email") return NextResponse.json({ error: "not found" }, { status: 404 });
    const reason = emailBlockReason({ ...p.data, draftApproved: d.data.state === "approved", optedOut: await isOptedOut(p.data) });
    if (reason) return NextResponse.json({ error: reason }, { status: 409 });

    const to = (p.data.business_email as string).toLowerCase();
    const url = `${origin.replace(/\/$/, "")}/unsubscribe/${await makeUnsubscribeToken(to, secret)}`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: d.data.subject || "Convergeo", text: withUnsubscribeFooter(d.data.body, url), headers: unsubscribeHeaders(url) }),
    });
    if (!res.ok) return NextResponse.json({ error: `Email provider refused (HTTP ${res.status})` }, { status: 502 });
    await sb.from("prospect_drafts").update({ state: "used", updated_at: new Date().toISOString() }).eq("id", draftId);
    await sb.from("vendor_prospects").update({ last_contacted_at: new Date().toISOString() }).eq("id", id);
    await logEvent(id, "email_sent", { detail: `draft ${draftId}` });
    return NextResponse.json({ sent: true });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
