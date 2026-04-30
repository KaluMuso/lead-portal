"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface NavProps {
  /** Optional right-side actions (e.g. Sign out, profile). */
  actions?: ReactNode;
  /** When true, the nav has a translucent backdrop blur — for content pages. */
  floating?: boolean;
  className?: string;
  homeHref?: string;
}

export function Nav({ actions, floating = true, className, homeHref = "/" }: NavProps) {
  return (
    <header
      className={cn(
        "w-full border-b border-line z-30",
        floating ? "sticky top-0 backdrop-blur bg-canvas/80" : "bg-canvas",
        className
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-convergeo-orange/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          aria-label="Convergeo home"
        >
          <Logo />
          <span className="hidden sm:inline-block text-xs text-muted border-l border-line ml-2 pl-3">
            Lead Portal
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {actions}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
