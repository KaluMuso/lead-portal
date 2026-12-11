import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { PROSPECT_STATUSES, canChangeStatus, lusakaToday, suggestNextStep, type ProspectStatus } from "@/lib/prospects/status";
import { addOptOut, logEvent } from "@/lib/prospects/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** PATCH { status?, next_step_at?, next_step_note?, notes?, clear_hold?, reinstate? } */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const id = Number((await ctx.params).id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "bad id" }, { status: 400 });
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "body required" }, { status: 400 });

    const sb = getServiceClient();
    const cur = await sb.from("vendor_prospects").select("*").eq("id", id).maybeSingle();
    if (cur.error) return apiErrorResponse(cur.error);
    if (!cur.data) return NextResponse.json({ error: "not found" }, { status: 404 });
    const p = cur.data as { status: ProspectStatus; hold_note: string | null; business_email: string | null; whatsapp: string | null; business_phone: string | null };

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.next_step_at !== undefined) {
      if (body.next_step_at !== null && !isDate(body.next_step_at)) return NextResponse.json({ error: "next_step_at must be YYYY-MM-DD" }, { status: 400 });
      patch.next_step_at = body.next_step_at;
    }
    if (typeof body.next_step_note === "string") patch.next_step_note = body.next_step_note.slice(0, 500);
    if (typeof body.notes === "string") patch.notes = body.notes.slice(0, 4000);
    if (typeof body.email_source_url === "string") {
      if (!/^https?:\/\//i.test(body.email_source_url) || body.email_source_url.length > 500) return NextResponse.json({ error: "email_source_url must be a http(s) link to where the email is published" }, { status: 400 });
      patch.email_source_url = body.email_source_url;
    }
    if (body.clear_hold === true && p.hold_note) {
      patch.hold_note = null;
      await logEvent(id, "hold_cleared", { detail: p.hold_note });
    }
    const reinstate = body.reinstate === true;
    if (body.status !== undefined) {
      if (!(PROSPECT_STATUSES as readonly string[]).includes(body.status)) return NextResponse.json({ error: "invalid status" }, { status: 400 });
      const to = body.status as ProspectStatus;
      if (!canChangeStatus(p.status, to, reinstate)) {
        return NextResponse.json({ error: "Do not contact is locked. Use reinstate to change it." }, { status: 409 });
      }
      if (to !== p.status) {
        patch.status = to;
        if (!isDate(body.next_step_at) && body.next_step_at !== null) {
          patch.next_step_at = suggestNextStep(to, lusakaToday(), isDate(body.visit_date) ? body.visit_date : undefined);
        }
        if (to === "do_not_contact") {
          patch.next_step_at = null;
          await addOptOut({ email: p.business_email, phone: p.whatsapp ?? p.business_phone, source: "manual", reason: "status set to Do not contact" });
        }
        await logEvent(id, p.status === "do_not_contact" ? "reinstated" : "status_change", { from_status: p.status, to_status: to });
      }
    }
    const up = await sb.from("vendor_prospects").update(patch).eq("id", id).select("*").single();
    if (up.error) return apiErrorResponse(up.error);
    return NextResponse.json({ prospect: up.data });
  } catch (e) {
    return apiErrorResponse(e);
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const id = Number((await ctx.params).id);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "bad id" }, { status: 400 });
    const sb = getServiceClient();
    const [p, ev] = await Promise.all([
      sb.from("vendor_prospects").select("*").eq("id", id).maybeSingle(),
      sb.from("prospect_events").select("*").eq("prospect_id", id).order("at", { ascending: false }).limit(100),
    ]);
    if (p.error) return apiErrorResponse(p.error);
    if (!p.data) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ prospect: p.data, events: ev.data ?? [] });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
