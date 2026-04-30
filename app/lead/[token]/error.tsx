"use client";

import { useEffect } from "react";
import { Nav } from "@/components/ui/Nav";
import { Button, ButtonLink } from "@/components/ui/Button";

/**
 * Route-level error boundary for `/lead/[token]`. Catches client-side
 * exceptions (including any residual hydration mismatches) and presents a
 * branded retry surface instead of Next's default unstyled error screen.
 */
export default function LeadError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface in browser console + any future error-tracking integration.
    console.error("[lead/[token]] runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full text-center">
          <div className="text-xs uppercase tracking-[0.18em] text-convergeo-orange font-semibold">
            Something went wrong
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-3">
            We couldn&apos;t load this profile.
          </h1>
          <p className="text-muted mt-4 leading-relaxed text-sm">
            This is on us, not you. Refresh the page to try again, or reply to
            the email we sent and we&apos;ll fix it.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={reset}>
              Try again
            </Button>
            <ButtonLink
              href="mailto:convergeozambia@gmail.com?subject=Lead%20profile%20won%27t%20load"
              variant="secondary"
            >
              Email Convergeo
            </ButtonLink>
          </div>

          {error.digest && (
            <div className="mt-8 text-[11px] text-subtle">
              Reference: <span className="font-mono">{error.digest}</span>
            </div>
          )}

          {process.env.NODE_ENV !== "production" && error.message && (
            <pre className="mt-6 text-left text-[11px] text-muted opacity-70 max-h-40 overflow-auto rounded-lg border border-line bg-surface p-3">
              {error.message}
            </pre>
          )}
        </div>
      </main>
    </div>
  );
}
