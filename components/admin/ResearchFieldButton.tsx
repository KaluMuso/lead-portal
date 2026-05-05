"use client";

import { useState } from "react";
import { Loader2, Search, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type ResearchableField =
  | "contact_email"
  | "phone"
  | "whatsapp"
  | "website"
  | "facebook"
  | "linkedin"
  | "instagram";

export type ResearchMode = "find" | "replace";

export function ResearchFieldButton({
  leadId,
  field,
  mode,
  label,
  className,
  size = "xs",
  onSuccess,
}: {
  leadId: number;
  field: ResearchableField;
  mode: ResearchMode;
  label?: string;
  className?: string;
  size?: "xs" | "sm";
  onSuccess?: (next: { field: string; value: string; source: string | null }) => void;
}) {
  const [state, setState] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [error, setError] = useState<string | null>(null);
  const [resolvedValue, setResolvedValue] = useState<string | null>(null);

  const text = label ?? (mode === "replace" ? "Replace this →" : "Find this →");

  async function handleClick() {
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/admin/research-lead-field", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, field, mode }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          (json && typeof json.error === "string" && json.error) ||
          `HTTP ${res.status}`;
        setError(msg);
        setState("err");
        return;
      }
      setResolvedValue(json.value || null);
      setState("ok");
      onSuccess?.({
        field: json.field || field,
        value: json.value || "",
        source: json.source ?? null,
      });
    } catch (e) {
      setError((e as Error).message);
      setState("err");
    }
  }

  const sizeCx = size === "sm" ? "text-xs" : "text-[11px]";
  const colorCx =
    mode === "replace"
      ? "text-convergeo-red hover:text-convergeo-red"
      : "text-convergeo-blue hover:text-convergeo-blue";

  if (state === "ok") {
    return (
      <span className={cn(sizeCx, "inline-flex items-center gap-1 text-convergeo-green", className)}>
        Found{resolvedValue ? `: ${resolvedValue}` : ""} — refresh to view
      </span>
    );
  }

  if (state === "err") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={cn(sizeCx, "inline-flex items-center gap-1 text-convergeo-red hover:underline", className)}
        title={error || "Try again"}
      >
        <RefreshCw className="h-3 w-3" />
        Retry — {error?.slice(0, 60) || "failed"}
      </button>
    );
  }

  const Icon = state === "loading" ? Loader2 : Search;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={state === "loading"}
      className={cn(
        sizeCx,
        colorCx,
        "inline-flex items-center gap-1 hover:underline disabled:opacity-50 disabled:pointer-events-none",
        className
      )}
    >
      <Icon className={cn("h-3 w-3", state === "loading" && "animate-spin")} />
      {state === "loading" ? "Searching…" : text}
    </button>
  );
}
