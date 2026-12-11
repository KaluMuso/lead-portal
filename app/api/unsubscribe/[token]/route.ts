import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyUnsubscribeToken } from "@/lib/prospects/unsubscribe";
import { addOptOut, logEvent } from "@/lib/prospects/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public. POST performs the unsubscribe (also serves RFC 8058 one-click). GET never changes anything. */
export async function POST(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const secret = process.env.UNSUBSCRIBE_SECRET;
  if (!secret) return NextResponse.json({ error: "not configured" }, { status: 500 });
  const email = await verifyUnsubscribeToken((await ctx.params).token, secret);
  if (!email) return NextResponse.json({ error: "invalid link" }, { status: 400 });
  try {
    await addOptOut({ email, source: "unsubscribe_link", reason: "unsubscribe link" });
    const sb = getServiceClient();
    const { data } = await sb.from("vendor_prospects").select("id,status").ilike("business_email", email);
    for (const p of data ?? []) {
      if (p.status !== "do_not_contact") {
        await sb.from("vendor_prospects").update({ status: "do_not_contact", next_step_at: null, updated_at: new Date().toISOString() }).eq("id", p.id);
        await logEvent(p.id, "unsubscribed", { from_status: p.status, to_status: "do_not_contact" });
      }
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "try again later" }, { status: 503 });
  }
}
