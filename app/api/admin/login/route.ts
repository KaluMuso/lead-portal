import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, timingSafeEqual, SESSION_MAX_AGE_MS } from "@/lib/admin-auth";

export const runtime = "nodejs";

// --- Login rate limiting -----------------------------------------------------
// In-memory, per-IP: MAX_ATTEMPTS failures within WINDOW_MS locks the IP out for
// LOCKOUT_MS. Note: this state is per server instance — good enough for a
// single-instance deployment; use Redis/Upstash if the app scales out.
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

type Attempts = { count: number; windowStart: number; lockedUntil: number };
const attemptsByIp = new Map<string, Attempts>();

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = attemptsByIp.get(ip);
  if (!entry) return { allowed: true, retryAfterSec: 0 };
  if (entry.lockedUntil > now) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000) };
  }
  if (now - entry.windowStart > WINDOW_MS) {
    attemptsByIp.delete(ip); // stale window
    return { allowed: true, retryAfterSec: 0 };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailure(ip: string) {
  const now = Date.now();
  const entry = attemptsByIp.get(ip);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    attemptsByIp.set(ip, { count: 1, windowStart: now, lockedUntil: 0 });
    return;
  }
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
  }
}

// -----------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { password } = await req.json().catch(() => ({}));
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_PASSWORD env var not set" }, { status: 500 });
  }
  if (typeof password !== "string" || !(await timingSafeEqual(password, expected))) {
    recordFailure(ip);
    return NextResponse.json({ error: "Invalid" }, { status: 401 });
  }

  attemptsByIp.delete(ip);

  // Issue an HMAC-signed session token (see lib/admin-auth.ts). Rotate
  // ADMIN_SESSION_SECRET to invalidate all sessions.
  const token = await createSessionToken();
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set("convergeo_admin", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_MS / 1000,
  });
  return resp;
}
