import { NextRequest } from "next/server";

/** Hash with SHA-256 (matches the cookie format set by /api/admin/login). */
async function sha256Hex(s: string): Promise<string> {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Verify the admin session cookie matches the configured ADMIN_PASSWORD hash. */
export async function verifyAdmin(req: NextRequest): Promise<boolean> {
  const cookie = req.cookies.get("convergeo_admin")?.value;
  if (!cookie) return false;
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return cookie === (await sha256Hex(expected));
}
