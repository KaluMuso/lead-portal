import { NextRequest } from "next/server";

/**
 * Admin session tokens.
 *
 * Format: `v1.<issuedAtMs>.<hmacHex>` where the HMAC-SHA256 signature covers
 * `v1.<issuedAtMs>` and is keyed by ADMIN_SESSION_SECRET (falling back to
 * ADMIN_PASSWORD so existing deployments keep working — set the dedicated
 * secret in production). Tokens expire SESSION_MAX_AGE_MS after issuance;
 * rotate the secret to invalidate all sessions immediately.
 */

export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
const TOKEN_VERSION = "v1";
// Tolerate small clock skew between instances when rejecting future-dated tokens.
const CLOCK_SKEW_MS = 60 * 1000;

function getSessionSecret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || null;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || /[^0-9a-f]/.test(hex)) return null;
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Create a signed session token for a just-authenticated admin. */
export async function createSessionToken(): Promise<string> {
  const secret = getSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET (or ADMIN_PASSWORD) not set");
  const payload = `${TOKEN_VERSION}.${Date.now()}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${payload}.${toHex(sig)}`;
}

/** Verify the admin session cookie: signature (constant-time) + expiry. */
export async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get("convergeo_admin")?.value;
  if (!token) return false;
  const secret = getSessionSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_VERSION) return false;

  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt)) return false;
  const now = Date.now();
  if (issuedAt > now + CLOCK_SKEW_MS) return false; // future-dated
  if (now - issuedAt > SESSION_MAX_AGE_MS) return false; // expired

  const sig = hexToBytes(parts[2]);
  if (!sig) return false;

  // crypto.subtle.verify performs a constant-time comparison internally.
  const key = await importHmacKey(secret);
  return crypto.subtle.verify(
    "HMAC",
    key,
    sig,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
}

/**
 * Constant-time string comparison (via SHA-256 digests, so lengths never leak).
 * Used for the login password check.
 */
export async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const ua = new Uint8Array(da);
  const ub = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}
