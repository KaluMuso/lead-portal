import { getServiceClient } from "@/lib/supabase";
import { normalizeZmPhone } from "./whatsapp";

export const ADMIN_ACTOR = "admin";

export async function logEvent(
  prospectId: number,
  kind: string,
  extra: { from_status?: string | null; to_status?: string | null; detail?: string | null } = {}
) {
  const sb = getServiceClient();
  await sb.from("prospect_events").insert({ prospect_id: prospectId, kind, ...extra });
}

/** Opt-out check by email (lower) and phone (last 9 digits). Called at approval AND send time. */
export async function isOptedOut(p: { business_email?: string | null; whatsapp?: string | null; business_phone?: string | null }): Promise<boolean> {
  const sb = getServiceClient();
  const email = p.business_email && !/not found/i.test(p.business_email) ? p.business_email.toLowerCase() : null;
  const phones = [p.whatsapp, p.business_phone].map(normalizeZmPhone).filter((x): x is string => !!x);
  const ors: string[] = [];
  if (email) ors.push(`email.eq.${email.replace(/[,()]/g, "")}`);
  for (const ph of phones) ors.push(`phone.eq.${ph}`);
  if (ors.length === 0) return false;
  const { data } = await sb.from("prospect_optouts").select("id").or(ors.join(",")).limit(1);
  return !!data && data.length > 0;
}

export async function addOptOut(o: { email?: string | null; phone?: string | null; source: "unsubscribe_link" | "reply" | "manual" | "import"; reason?: string }) {
  const sb = getServiceClient();
  const email = o.email ? o.email.toLowerCase() : null;
  const phone = normalizeZmPhone(o.phone ?? null);
  if (email) await sb.from("prospect_optouts").upsert({ email, source: o.source, reason: o.reason ?? null }, { onConflict: "email", ignoreDuplicates: true });
  if (phone) await sb.from("prospect_optouts").upsert({ phone, source: o.source, reason: o.reason ?? null }, { onConflict: "phone", ignoreDuplicates: true });
}
