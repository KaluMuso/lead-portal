/** 1:1 WhatsApp click-to-chat links. Never sends anything; the human presses send. */

/** Normalise a Zambian number to digits-only E.164 (no +). Returns null if not plausible. */
export function normalizeZmPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s || /not found/i.test(s)) return null;
  let d = s.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "260" + d.slice(1);
  else if (d.length === 9) d = "260" + d;
  return /^260\d{9}$/.test(d) ? d : null;
}

export type OutreachGate = {
  status: string;
  hold_note?: string | null;
  draftApproved: boolean;
  whatsapp?: string | null;
  business_phone?: string | null;
  optedOut?: boolean;
};

/** Returns null when allowed, else the reason the button must be disabled. */
export function whatsappBlockReason(g: OutreachGate): string | null {
  if (g.status === "do_not_contact" || g.optedOut) return "Do not contact";
  if (g.status === "wrong_number") return "Wrong number";
  if (g.hold_note) return `On hold: ${g.hold_note}`;
  if (!normalizeZmPhone(g.whatsapp) && !normalizeZmPhone(g.business_phone)) return "No WhatsApp number";
  if (!g.draftApproved) return "Draft not approved";
  return null;
}

/** Build the wa.me link, or null if blocked. */
export function buildWhatsAppLink(g: OutreachGate, body: string): string | null {
  if (whatsappBlockReason(g)) return null;
  const num = normalizeZmPhone(g.whatsapp) ?? normalizeZmPhone(g.business_phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(body)}`;
}
