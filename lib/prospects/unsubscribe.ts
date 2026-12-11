/** Signed unsubscribe tokens: `v1.<base64url(email)>.<hmac>`; HMAC-SHA256 over `v1.<b64>`. */

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

async function sign(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

export async function makeUnsubscribeToken(email: string, secret: string): Promise<string> {
  const body = `v1.${b64url(enc.encode(email.trim().toLowerCase()))}`;
  return `${body}.${await sign(secret, body)}`;
}

/** Returns the email, or null if malformed / bad signature. */
export async function verifyUnsubscribeToken(token: string, secret: string): Promise<string | null> {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = await sign(secret, body);
  if (expected.length !== parts[2].length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ parts[2].charCodeAt(i);
  if (diff !== 0) return null;
  try {
    return Buffer.from(parts[1], "base64url").toString("utf8");
  } catch {
    return null;
  }
}

/** Email may be sent only if published, not opted out, and the draft is approved. */
export function emailBlockReason(p: {
  status: string;
  hold_note?: string | null;
  business_email?: string | null;
  email_source_url?: string | null;
  optedOut?: boolean;
  draftApproved: boolean;
}): string | null {
  if (p.status === "do_not_contact" || p.optedOut) return "Do not contact";
  if (p.hold_note) return `On hold: ${p.hold_note}`;
  if (!p.business_email || /not found/i.test(p.business_email)) return "No email";
  if (!p.email_source_url) return "Email not confirmed as published";
  if (!p.draftApproved) return "Draft not approved";
  return null;
}
