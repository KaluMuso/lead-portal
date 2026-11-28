import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STUCK_DAYS = 7;

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const cutoff = new Date(Date.now() - STUCK_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // (sent AND no reply AND sent>7d ago) OR (bounced) OR (verification in invalid/no_email/disposable AND not unsubscribed)
  const orFilter = [
    `and(pipeline_status.eq.sent,replied_at.is.null,sent_at.lt.${cutoff})`,
    `pipeline_status.eq.bounced`,
    `and(email_verification_status.in.(invalid,no_email,disposable),pipeline_status.neq.unsubscribed)`,
  ].join(",");

  const { data, error, count } = await sb
    .from("company_cold_leads")
    .select(
      "id, company_name, trading_name, contact_email, phone, whatsapp, email_verification_status, pipeline_status, sent_at, replied_at, bounce_reason, recheck_count, last_recheck_at",
      { count: "exact" }
    )
    .or(orFilter)
    .order("sent_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .limit(500);

  if (error) {
    return apiErrorResponse(error);
  }
  return NextResponse.json({ leads: data ?? [], count: count ?? data?.length ?? 0 });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}
