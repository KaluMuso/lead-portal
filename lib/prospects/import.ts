/** CSV import for vendor prospects: parse, map, dedupe, skip. Pure. */

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x !== "")) rows.push(row);
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])));
}

const clean = (v: string | undefined): string | null => {
  const s = (v ?? "").trim();
  return !s || /^(not found|n\/a|none|unknown)$/i.test(s) ? null : s;
};

export type ProspectImportRow = {
  dedupe_key: string;
  company_name: string;
  trading_name: string | null;
  sector: string | null;
  area: string | null;
  landmark: string | null;
  city: string | null;
  business_phone: string | null;
  whatsapp: string | null;
  business_email: string | null;
  email_source_url: null; // never inferred from research files
  facebook_url: string | null;
  instagram_url: string | null;
  website: string | null;
  google_maps_url: string | null;
  sells_online_now: string | null;
  approx_followers: string | null;
  source_url: string | null;
  date_checked: string | null;
  confidence: "high" | "medium" | "low" | null;
  review_flags: string[];
  notes: string | null;
  shortlist_rank: number | null;
  hold_note: string | null;
};

export type SkipReason = "do_not_contact" | "opted_out" | "no_contact_channel" | "no_name";
export type ImportPlan = {
  rows: ProspectImportRow[];
  skipped: { line: number; company_name: string; reason: SkipReason }[];
  duplicatesInFile: number;
};

const digits = (v: string | null) => (v ? v.replace(/\D/g, "") : "");

export function dedupeKey(r: { business_phone: string | null; whatsapp: string | null; company_name: string; area: string | null }): string {
  const p = digits(r.whatsapp) || digits(r.business_phone);
  if (p.length >= 9) return `tel:${p.slice(-9)}`;
  return `name:${r.company_name.toLowerCase().replace(/\s+/g, " ").trim()}|${(r.area ?? "").toLowerCase()}`;
}

/**
 * True only for a prospect-level opt-out (status/column/flags), NOT for the shortlist's
 * "DO NOT CONTACT: King decides" which is a hold (see holdNote).
 */
export function isDoNotContact(raw: Record<string, string>): boolean {
  const flag = (k: string) => /^(yes|true|1|y)$/i.test((raw[k] ?? "").trim());
  if (flag("do_not_contact") || flag("do-not-contact")) return true;
  if (/do[ _-]?not[ _-]?contact/i.test(raw.status ?? "")) return true;
  const flags = raw.review_flags ?? "";
  return /(^|\|)\s*(DO[ _-]?NOT[ _-]?CONTACT|OPTED[ _-]?OUT|UNSUBSCRIBED)\s*(\||$)/i.test(flags);
}

export function holdNote(raw: Record<string, string>): string | null {
  return /DO NOT CONTACT:\s*King decides/i.test(raw.shortlist_note ?? "") ? "King decides" : null;
}

export function planImport(
  records: Record<string, string>[],
  optouts: { emails?: Set<string>; phones?: Set<string> } = {}
): ImportPlan {
  const out: ImportPlan = { rows: [], skipped: [], duplicatesInFile: 0 };
  const seen = new Set<string>();
  records.forEach((raw, idx) => {
    const line = idx + 2;
    const name = clean(raw.company_name) ?? clean(raw.trading_name);
    if (!name) { out.skipped.push({ line, company_name: "", reason: "no_name" }); return; }
    if (isDoNotContact(raw)) { out.skipped.push({ line, company_name: name, reason: "do_not_contact" }); return; }
    const phone = clean(raw.business_phone);
    const wa = clean(raw.whatsapp);
    const email = clean(raw.business_email);
    if (
      (email && optouts.emails?.has(email.toLowerCase())) ||
      [phone, wa].some((p) => p && optouts.phones?.has(digits(p).slice(-9)))
    ) { out.skipped.push({ line, company_name: name, reason: "opted_out" }); return; }
    if (!phone && !wa && !email && !clean(raw.facebook_url) && !clean(raw.instagram_url)) {
      out.skipped.push({ line, company_name: name, reason: "no_contact_channel" });
      return;
    }
    const conf = (raw.confidence ?? "").toLowerCase();
    const rank = Number.parseInt(raw.rank ?? "", 10);
    const row: ProspectImportRow = {
      dedupe_key: "",
      company_name: name,
      trading_name: clean(raw.trading_name),
      sector: clean(raw.sector),
      area: clean(raw.area),
      landmark: clean(raw.landmark),
      city: clean(raw.city),
      business_phone: phone,
      whatsapp: wa,
      business_email: email,
      email_source_url: null,
      facebook_url: clean(raw.facebook_url),
      instagram_url: clean(raw.instagram_url),
      website: clean(raw.website),
      google_maps_url: clean(raw.google_maps_url),
      sells_online_now: clean(raw.sells_online_now),
      approx_followers: clean(raw.approx_followers),
      source_url: clean(raw.source_url),
      date_checked: /^\d{4}-\d{2}-\d{2}$/.test(raw.date_checked ?? "") ? raw.date_checked : null,
      confidence: conf === "high" || conf === "medium" || conf === "low" ? conf : null,
      review_flags: (raw.review_flags ?? "").split("|").map((s) => s.trim()).filter(Boolean),
      notes: clean(raw.notes),
      shortlist_rank: Number.isFinite(rank) ? rank : null,
      hold_note: holdNote(raw),
    };
    row.dedupe_key = dedupeKey(row);
    if (seen.has(row.dedupe_key)) { out.duplicatesInFile++; return; }
    seen.add(row.dedupe_key);
    out.rows.push(row);
  });
  return out;
}

/** Default-hidden flag groups in the list view. */
export function isDefaultHidden(flags: string[]): boolean {
  return flags.some((f) => /^(CHAIN\/CORPORATE|OFF-PILOT|off-focus)/i.test(f));
}
