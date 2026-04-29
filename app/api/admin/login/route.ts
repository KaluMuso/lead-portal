import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({}));
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_PASSWORD env var not set" }, { status: 500 });
  }
  if (password !== expected) {
    return NextResponse.json({ error: "Invalid" }, { status: 401 });
  }

  // Set a signed cookie so /api/admin/leads can verify on subsequent requests.
  // For MVP we use a simple HttpOnly cookie with the password hash; rotate ADMIN_PASSWORD
  // to invalidate sessions.
  const cookieValue = await hash(expected);
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set("convergeo_admin", cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  return resp;
}

async function hash(s: string): Promise<string> {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
