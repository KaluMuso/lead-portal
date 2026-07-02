"use client";

import { useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (resp.ok) {
        sessionStorage.setItem("convergeo_admin", "ok");
        onSuccess();
      } else if (resp.status === 429) {
        setError("Too many attempts — locked out. Try again in a few minutes.");
      } else {
        setError("Wrong password.");
      }
    } catch {
      setError("Network error — try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen relative flex items-center justify-center px-5 bg-hero-light dark:bg-hero-dark">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card padding="lg" className="w-full max-w-sm">
        <div className="flex items-center justify-center mb-6">
          <Logo size={36} showWordmark={false} />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-center">Admin sign-in</h1>
        <p className="mt-1 text-sm text-muted text-center">
          Convergeo Lead Portal · Lusaka
        </p>
        <form onSubmit={login} className="mt-6 space-y-3">
          <div className="relative">
            <Lock className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="current-password"
              className="w-full h-11 pl-9 pr-3 rounded-lg bg-canvas border border-strong text-ink placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/60 focus:border-transparent transition-shadow"
              autoFocus
            />
          </div>
          {error && (
            <div role="alert" className="text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}
          <Button type="submit" className="w-full" loading={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
              </>
            ) : (
              <>Sign in</>
            )}
          </Button>
        </form>
        <p className="mt-6 text-xs text-muted text-center">
          Sessions expire after 8 hours. Rotate the session secret to invalidate them.
        </p>
      </Card>
    </main>
  );
}
