import { NextRequest, NextResponse } from "next/server";
import { getServiceClient, type Lead } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, trading_name, summary, sector, primary_city, primary_province, contact_email, phone, website, whatsapp, facebook, digital_score, digital_maturity, scoring_breakdown, conversion_trigger, personalized_hook, pipeline_status, email_verification_status, last_enriched_at, created_at"
    )
    .eq("id", numericId)
    .maybeSingle();
  if (error) {
    console.error("lead pdf fetch failed", error.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Lazy-load to keep this Node module out of the client bundle.
  const [{ pdf }, { LeadProfilePdf }, React] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/pdf/LeadProfilePdf"),
    import("react"),
  ]);

  const lead = data as Lead;
  // `LeadProfilePdf` returns a <Document>; cast keeps @react-pdf's pdf() API happy.
  const element = React.createElement(LeadProfilePdf, { lead }) as Parameters<
    typeof pdf
  >[0];
  // `pdf().toBlob()` works in Node 18+ via undici Blob/streams.
  const instance = pdf(element);
  const blob = await instance.toBlob();
  const buf = Buffer.from(await blob.arrayBuffer());

  const filename = `convergeo-${(lead.trading_name || lead.company_name || "lead-" + lead.id)
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}.pdf`;

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
