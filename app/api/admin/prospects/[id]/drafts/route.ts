import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { TEMPLATE_KEYS, renderTemplate, type TemplateKey } from "@/lib/prospects/drafts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { template } -> creates a DRAFT (never approved, never sent). */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!(await verifyAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const id = Number((await ctx.params).id);
    const body = await req.json().catch(() => null);
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "bad id" }, { status: 400 });
    if (!body || !(TEMPLATE_KEYS as readonly string[]).includes(body.template)) return NextResponse.json({ error: "unknown template" }, { status: 400 });
    const sb = getServiceClient();
    const p = await sb.from("vendor_prospects").select("trading_name,company_name,area,sector,status").eq("id", id).maybeSingle();
    if (p.error) return apiErrorResponse(p.error);
    if (!p.data) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (p.data.status === "do_not_contact") return NextResponse.json({ error: "Do not contact" }, { status: 409 });
    const sender = process.env.PROSPECT_SENDER_NAME || "Prosper";
    const r = renderTemplate(body.template as TemplateKey, {
      tradingName: p.data.trading_name || p.data.company_name,
      area: p.data.area,
      sector: p.data.sector,
      sender,
    });
    const ins = await sb.from("prospect_drafts").insert({ prospect_id: id, channel: r.channel, template_key: body.template, subject: r.subject, body: r.body }).select("*").single();
    if (ins.error) return apiErrorResponse(ins.error);
    return NextResponse.json({ draft: ins.data });
  } catch (e) {
    return apiErrorResponse(e);
  }
}
