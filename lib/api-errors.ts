import { NextResponse } from "next/server";

const NETWORK_PATTERN = /fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|network/i;

export const DB_UNREACHABLE_MESSAGE =
  "Database unreachable — the Supabase project may be paused. Resume it in the Supabase dashboard.";

function messageOf(err: unknown): string {
  if (err instanceof Error) {
    const cause = (err as Error & { cause?: unknown }).cause;
    return `${err.message} ${cause instanceof Error ? cause.message : ""}${
      cause && typeof cause === "object" && "code" in cause ? ` ${(cause as { code?: string }).code}` : ""
    }`;
  }
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message);
  }
  return String(err);
}

export function isDbUnreachable(err: unknown): boolean {
  return NETWORK_PATTERN.test(messageOf(err));
}

/**
 * Turn a thrown error or a Supabase `{ error }` into a JSON response.
 * Network failures become 503 db_unreachable; everything else is a plain 500
 * with the message only (never a stack trace).
 */
export function apiErrorResponse(err: unknown): NextResponse {
  if (isDbUnreachable(err)) {
    return NextResponse.json(
      { error: DB_UNREACHABLE_MESSAGE, code: "db_unreachable" },
      { status: 503 }
    );
  }
  const message =
    err && typeof err === "object" && "message" in err
      ? String((err as { message?: unknown }).message)
      : "Internal error";
  return NextResponse.json({ error: message }, { status: 500 });
}
