"use client";

import { useTheme } from "next-themes";
import { Moon, Sun, Monitor } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

const ORDER = ["light", "dark", "system"] as const;

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useMounted();

  function next() {
    const current = (theme as (typeof ORDER)[number]) ?? "system";
    const idx = ORDER.indexOf(current);
    setTheme(ORDER[(idx + 1) % ORDER.length]);
  }

  // SSR placeholder — keeps layout stable, avoids hydration flash.
  if (!mounted) {
    return <div aria-hidden className={cn("h-9 w-9 rounded-lg", className)} />;
  }

  const showDark = theme === "dark" || (theme === "system" && resolvedTheme === "dark");
  const Icon = theme === "system" ? Monitor : showDark ? Sun : Moon;
  const label =
    theme === "system"
      ? "System theme — click to use light"
      : showDark
      ? "Dark theme — click to use system"
      : "Light theme — click to use dark";

  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          onClick={next}
          aria-label={label}
          className={cn(
            "h-9 w-9 inline-flex items-center justify-center rounded-lg",
            "border border-line bg-surface text-ink transition-colors",
            "hover:bg-elevated hover:border-strong",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-convergeo-orange/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
            className
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          className="rounded-md border border-line bg-surface text-ink text-xs px-2.5 py-1.5 shadow-elevated z-50"
        >
          {label}
          <Tooltip.Arrow className="fill-[rgb(var(--bg-surface))]" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
