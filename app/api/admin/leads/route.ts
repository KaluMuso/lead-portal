import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";

export const runtime = "nodejs";

async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const cookie = req.cookies.get("convergeo_admin")?.value;
  if (!cookie) return false;
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(expected));
  const hash = Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return cookie === hash;
}

export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sb = getServiceClient();
  const { data, error } = await sb
    .from("company_cold_leads")
    .select(
      "id, access_token, company_name, sector, primary_city, contact_email, digital_score, pipeline_status, email_verification_status, last_enriched_at"
    )
    .order("id", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ leads: data || [] });
}
