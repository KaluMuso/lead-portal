import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabase";
import { verifyAdmin } from "@/lib/admin-auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { fetchAllRows } from "@/lib/fetch-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Row = {
  id: number;
  facebook: string | null;
  linkedin: string | null;
  instagram: string | null;
  whatsapp: string | null;
  pipeline_status: string | null;
  sector: string | null;
  company_name: string | null;
  trading_name: string | null;
  digital_score: number | null;
  last_enriched_at: string | null;
  updated_at: string | null;
};

function nonempty(v: string | null | undefined) {
  return v != null && String(v).trim() !== "";
}

async function handle(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getServiceClient();
  const { data, error } = await fetchAllRows<Row>(() =>
    sb
      .from("company_cold_leads")
      .select(
        "id, facebook, linkedin, instagram, whatsapp, pipeline_status, sector, company_name, trading_name, digital_score, last_enriched_at, updated_at"
      )
      .neq("pipeline_status", "skipped")
      .order("id", { ascending: true })
  );

  if (error) return apiErrorResponse(error);

  const rows = data;
  const total = rows.length;
  const has_fb = rows.filter((r) => nonempty(r.facebook)).length;
  const has_li = rows.filter((r) => nonempty(r.linkedin)).length;
  const has_ig = rows.filter((r) => nonempty(r.instagram)).length;
  const has_wa = rows.filter((r) => nonempty(r.whatsapp)).length;

  const pct = (n: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);

  const sectorMap = new Map<
    string,
    { sector: string; fb: number; li: number; ig: number; wa: number; n: number }
  >();
  for (const r of rows) {
    const sec = r.sector || "Unknown";
    if (!sectorMap.has(sec)) {
      sectorMap.set(sec, { sector: sec, fb: 0, li: 0, ig: 0, wa: 0, n: 0 });
    }
    const g = sectorMap.get(sec)!;
    g.n += 1;
    if (nonempty(r.facebook)) g.fb += 1;
    if (nonempty(r.linkedin)) g.li += 1;
    if (nonempty(r.instagram)) g.ig += 1;
    if (nonempty(r.whatsapp)) g.wa += 1;
  }
  const sectorSocial = Array.from(sectorMap.values())
    .sort((a, b) => b.n - a.n)
    .slice(0, 12);

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const recentFinds = rows
    .filter((r) => {
      const ts = r.updated_at || r.last_enriched_at;
      if (!ts) return false;
      return new Date(ts).getTime() >= weekAgo && (nonempty(r.facebook) || nonempty(r.linkedin));
    })
    .sort((a, b) => {
      const tb = new Date(b.updated_at || b.last_enriched_at || 0).getTime();
      const ta = new Date(a.updated_at || a.last_enriched_at || 0).getTime();
      return tb - ta;
    })
    .slice(0, 16)
    .map((r) => ({
      id: r.id,
      name: r.trading_name || r.company_name || `Lead #${r.id}`,
      facebook: r.facebook,
      linkedin: r.linkedin,
    }));

  const gapLeaders = rows
    .filter(
      (r) =>
        typeof r.digital_score === "number" &&
        r.digital_score >= 60 &&
        (!nonempty(r.facebook) || !nonempty(r.linkedin))
    )
    .sort((a, b) => (b.digital_score ?? 0) - (a.digital_score ?? 0))
    .slice(0, 15)
    .map((r) => ({
      id: r.id,
      name: r.trading_name || r.company_name || `Lead #${r.id}`,
      digital_score: r.digital_score,
      missing: [
        !nonempty(r.facebook) ? "Facebook" : null,
        !nonempty(r.linkedin) ? "LinkedIn" : null,
      ].filter(Boolean) as string[],
    }));

  return NextResponse.json({
    kpis: {
      total,
      has_fb,
      has_li,
      has_ig,
      has_wa,
      pct_fb: pct(has_fb),
      pct_li: pct(has_li),
      pct_ig: pct(has_ig),
      pct_wa: pct(has_wa),
    },
    sectorSocial,
    recentFinds,
    gapLeaders,
    generatedAt: new Date().toISOString(),
  });
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch (e) {
    return apiErrorResponse(e);
  }
}
