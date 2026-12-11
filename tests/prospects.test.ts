import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, planImport, isDoNotContact, dedupeKey } from "../lib/prospects/import.ts";
import { normalizeZmPhone, whatsappBlockReason, buildWhatsAppLink } from "../lib/prospects/whatsapp.ts";
import { isDue, sortDue, suggestNextStep, canChangeStatus, lusakaToday, addDays } from "../lib/prospects/status.ts";
import { makeUnsubscribeToken, verifyUnsubscribeToken, emailBlockReason } from "../lib/prospects/unsubscribe.ts";
import { withUnsubscribeFooter, unsubscribeHeaders, stateAfterEdit } from "../lib/prospects/drafts.ts";

const HDR = "rank,company_name,trading_name,sector,area,business_phone,whatsapp,business_email,facebook_url,instagram_url,confidence,notes,review_flags,shortlist_note,status";
const csv = (...lines: string[]) => [HDR, ...lines].join("\n");

test("parseCsv handles quotes, commas, embedded newlines", () => {
  const r = parseCsv('a,b\n"x, y","line1\nline2"\n');
  assert.deepEqual(r, [{ a: "x, y", b: "line1\nline2" }]);
});

test("import keeps flags + confidence, nulls 'not found', never sets email_source_url", () => {
  const p = planImport(parseCsv(csv(
    '1,Acme,Acme,phones,Kamwala,+260976000001,+260976000001,a@b.zm,not found,not found,high,n,LOW-CONFIDENCE | OFF-PILOT sector (solar),,'
  )));
  assert.equal(p.rows.length, 1);
  const r = p.rows[0];
  assert.equal(r.confidence, "high");
  assert.deepEqual(r.review_flags, ["LOW-CONFIDENCE", "OFF-PILOT sector (solar)"]);
  assert.equal(r.facebook_url, null);
  assert.equal(r.email_source_url, null);
  assert.equal(r.shortlist_rank, 1);
});

test("import skips Do-not-contact (status, flag) but treats shortlist 'King decides' as a hold", () => {
  const p = planImport(parseCsv(csv(
    '1,A,A,s,x,+260976000001,,,,,high,,,,do_not_contact',
    '2,B,B,s,x,+260976000002,,,,,high,,DO NOT CONTACT | note,,',
    '3,C,C,s,x,+260976000003,,,,,high,,,"high. DO NOT CONTACT: King decides.",'
  )));
  assert.deepEqual(p.skipped.map((s) => [s.company_name, s.reason]), [["A", "do_not_contact"], ["B", "do_not_contact"]]);
  assert.equal(p.rows.length, 1);
  assert.equal(p.rows[0].hold_note, "King decides");
});

test("import skips opted-out phones/emails, no-channel rows, and dedupes in file", () => {
  const p = planImport(parseCsv(csv(
    '1,A,A,s,x,+260976000001,,,,,high,,,,',
    '2,B,B,s,x,not found,not found,z@z.zm,,,high,,,,',
    '3,C,C,s,x,not found,not found,not found,not found,not found,high,,,,',
    '4,A2,A,s,x,0976000004,,,,,high,,,,',
    '5,A3,A,s,x,+260976000004,,,,,high,,,,'
  )), { emails: new Set(["z@z.zm"]), phones: new Set(["976000001"]) });
  assert.deepEqual(p.skipped.map((s) => s.reason), ["opted_out", "opted_out", "no_contact_channel"]);
  assert.equal(p.rows.length, 1);
  assert.equal(p.duplicatesInFile, 1);
});

test("isDoNotContact does not match ordinary notes", () => {
  assert.equal(isDoNotContact({ notes: "do not contact before 9am" }), false);
  assert.equal(dedupeKey({ business_phone: "+260 976 000 001", whatsapp: null, company_name: "x", area: null }), "tel:976000001");
});

test("phone normalisation and WhatsApp link gating", () => {
  assert.equal(normalizeZmPhone("0976 765 177"), "260976765177");
  assert.equal(normalizeZmPhone("+260976765177"), "260976765177");
  assert.equal(normalizeZmPhone("not found"), null);
  assert.equal(normalizeZmPhone("12345"), null);
  const ok = { status: "new", draftApproved: true, whatsapp: "+260976765177" };
  assert.equal(buildWhatsAppLink(ok, "Hi & bye"), "https://wa.me/260976765177?text=Hi%20%26%20bye");
  assert.equal(buildWhatsAppLink({ ...ok, draftApproved: false }, "x"), null);
  assert.equal(buildWhatsAppLink({ ...ok, status: "do_not_contact" }, "x"), null);
  assert.equal(buildWhatsAppLink({ ...ok, hold_note: "King decides" }, "x"), null);
  assert.equal(buildWhatsAppLink({ ...ok, optedOut: true }, "x"), null);
  assert.equal(whatsappBlockReason({ status: "new", draftApproved: true }), "No WhatsApp number");
});

test("due list: Lusaka date, terminal statuses excluded, ordering", () => {
  assert.equal(lusakaToday(new Date("2026-12-11T23:30:00Z")), "2026-12-12");
  const today = "2026-12-12";
  const rows = [
    { id: 1, status: "call_back", next_step_at: "2026-12-12", shortlist_rank: 5 },
    { id: 2, status: "no_answer", next_step_at: "2026-12-10", shortlist_rank: null },
    { id: 3, status: "wrong_number", next_step_at: "2026-12-01", shortlist_rank: 1 },
    { id: 4, status: "not_now", next_step_at: "2026-12-13", shortlist_rank: 1 },
    { id: 5, status: "new", next_step_at: null, shortlist_rank: 1 },
    { id: 6, status: "send_info", next_step_at: "2026-12-12", shortlist_rank: 2 },
  ];
  assert.deepEqual(sortDue(rows, today).map((r) => r.id), [2, 6, 1]);
  assert.equal(isDue({ status: "do_not_contact", next_step_at: "2020-01-01" }, today), false);
  assert.equal(suggestNextStep("not_now", today), "2027-01-11");
  assert.equal(suggestNextStep("call_back", today), addDays(today, 2));
  assert.equal(suggestNextStep("onboarding", today), null);
});

test("do_not_contact is sticky without reinstate", () => {
  assert.equal(canChangeStatus("do_not_contact", "call_back"), false);
  assert.equal(canChangeStatus("do_not_contact", "call_back", true), true);
  assert.equal(canChangeStatus("new", "call_back"), true);
});

test("unsubscribe token round-trips and rejects tampering", async () => {
  const t = await makeUnsubscribeToken("A@B.zm", "s3cret");
  assert.equal(await verifyUnsubscribeToken(t, "s3cret"), "a@b.zm");
  assert.equal(await verifyUnsubscribeToken(t, "other"), null);
  const bad = t.replace(/^v1\.[^.]+/, "v1." + Buffer.from("evil@x.zm").toString("base64url"));
  assert.equal(await verifyUnsubscribeToken(bad, "s3cret"), null);
  assert.equal(await verifyUnsubscribeToken("garbage", "s3cret"), null);
});

test("email gating: published email + approved draft + not opted out", () => {
  const ok = { status: "new", business_email: "a@b.zm", email_source_url: "https://x", draftApproved: true };
  assert.equal(emailBlockReason(ok), null);
  assert.equal(emailBlockReason({ ...ok, email_source_url: null }), "Email not confirmed as published");
  assert.equal(emailBlockReason({ ...ok, optedOut: true }), "Do not contact");
  assert.equal(emailBlockReason({ ...ok, draftApproved: false }), "Draft not approved");
  assert.equal(emailBlockReason({ ...ok, business_email: "not found" }), "No email");
});

test("email always carries unsubscribe footer + one-click headers; edits drop approval", () => {
  const url = "https://leads.example/unsubscribe/tok";
  assert.match(withUnsubscribeFooter("Hi", url), /unsubscribe here: https:\/\/leads\.example\/unsubscribe\/tok$/);
  assert.equal(unsubscribeHeaders(url)["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.equal(stateAfterEdit("approved"), "draft");
});

import { buildSummary } from "../lib/prospects/summary.ts";
import { renderTemplate } from "../lib/prospects/drafts.ts";

test("monday summary counts events, overdue list and by-status", () => {
  const ps = [
    { id: 1, company_name: "A", trading_name: null, status: "call_back", next_step_at: "2026-12-10", shortlist_rank: 1 },
    { id: 2, company_name: "B", trading_name: "Bee", status: "do_not_contact", next_step_at: "2026-12-01", shortlist_rank: null },
    { id: 3, company_name: "C", trading_name: null, status: "no_answer", next_step_at: "2026-12-14", shortlist_rank: null },
  ];
  const ev = [
    { prospect_id: 1, kind: "status_change", to_status: "visit_booked", at: "x" },
    { prospect_id: 2, kind: "unsubscribed", to_status: "do_not_contact", at: "x" },
    { prospect_id: 1, kind: "whatsapp_opened", to_status: null, at: "x" },
  ];
  const s = buildSummary(ps, ev, "2026-12-14", "2026-12-07");
  assert.equal(s.visitsBooked, 1);
  assert.equal(s.optOuts, 1);
  assert.equal(s.dueToday, 1);
  assert.deepEqual(s.overdue.map((o) => o.id), [1]);
  assert.match(s.text, /By status:/);
});

test("templates: no MoMo, no commission promise, opt-out line on WhatsApp, email has no unsubscribe until sent", () => {
  const c = { tradingName: "Acme", area: "Kamwala", sector: "phones", sender: "Prosper" };
  for (const k of ["whatsapp_intro", "whatsapp_send_info", "whatsapp_visit", "whatsapp_callback", "email_intro"] as const) {
    const r = renderTemplate(k, c);
    assert.doesNotMatch(r.body, /momo|commission|0%|free/i);
    if (r.channel === "whatsapp") assert.match(r.body, /STOP/);
  }
  assert.match(renderTemplate("email_intro", c).subject ?? "", /Convergeo/);
});
