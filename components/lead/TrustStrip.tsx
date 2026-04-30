"use client";

import { Logo } from "@/components/ui/Logo";

const PLACEHOLDER_LOGOS = ["MUSIKA", "LOLC", "Samfya Marines", "ZNFU"] as const;

export function TrustStrip() {
  return (
    <section
      aria-label="About Convergeo"
      className="border-y border-line bg-surface/60 dark:bg-surface/30"
    >
      <div className="max-w-3xl mx-auto px-5 sm:px-6 py-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-5 lg:gap-8">
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Logo size={36} />
            <p className="text-sm font-medium text-ink leading-snug max-w-[12rem]">
              30+ Zambian businesses launched
            </p>
          </div>
          <div className="flex-1 min-w-0">
            <div className="-mx-1 flex gap-2 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-none">
              {PLACEHOLDER_LOGOS.map((label) => (
                <div
                  key={label}
                  className="snap-start shrink-0 rounded-lg border border-line bg-surface px-4 py-2.5 grayscale opacity-85 hover:grayscale-0 hover:opacity-100 transition-[filter,opacity] duration-200"
                >
                  <span className="text-[11px] font-semibold tracking-wide text-muted uppercase whitespace-nowrap">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-muted sm:whitespace-nowrap lg:text-right shrink-0 max-w-[16rem] sm:max-w-none">
            Based in Lusaka · serving all 10 provinces
          </p>
        </div>
      </div>
    </section>
  );
}
