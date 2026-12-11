"use client";

import { use, useState } from "react";

export default function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function go() {
    setState("busy");
    const r = await fetch(`/api/unsubscribe/${encodeURIComponent(token)}`, { method: "POST" }).catch(() => null);
    setState(r?.ok ? "done" : "error");
  }
  return (
    <main className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold">Unsubscribe</h1>
      {state === "done" ? (
        <p className="mt-4 text-muted">You are unsubscribed. We will not email you again.</p>
      ) : (
        <>
          <p className="mt-4 text-muted">Press the button to stop receiving emails from Convergeo.</p>
          <button onClick={go} disabled={state === "busy"} className="mt-6 rounded-lg bg-convergeo-orange px-5 py-2.5 text-white disabled:opacity-50">
            {state === "busy" ? "Working…" : "Unsubscribe me"}
          </button>
          {state === "error" && <p className="mt-4 text-sm text-red-600">That did not work. Please reply to the email and ask us to stop.</p>}
        </>
      )}
    </main>
  );
}
