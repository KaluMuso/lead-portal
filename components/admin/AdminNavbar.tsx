"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import useSWR from "swr";
import {
  LayoutDashboard,
  Users,
  ArrowRightToLine,
  Share2,
  Building2,
  GitBranch,
  Activity,
  MapPin,
  Database,
  DollarSign,
  Menu,
  Inbox,
} from "lucide-react";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: "non-replies";
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/prospects", label: "Prospects", icon: Users },
  { href: "/admin/non-replies", label: "Non-Replies", icon: Inbox, badgeKey: "non-replies" },
  { href: "/admin/omitted", label: "Omitted", icon: ArrowRightToLine },
  { href: "/admin/socials", label: "Socials", icon: Share2 },
  { href: "/admin/sectors", label: "Sectors", icon: Building2 },
  { href: "/admin/funnel", label: "Funnel", icon: GitBranch },
  { href: "/admin/performance", label: "Performance", icon: Activity },
  { href: "/admin/geography", label: "Geography", icon: MapPin },
  { href: "/admin/sources", label: "Sources", icon: Database },
  { href: "/admin/costs", label: "Costs", icon: DollarSign },
];

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

function useNonRepliesCount(): number | null {
  const { data } = useSWR<{ count: number }>("/api/admin/non-replies", fetcher, {
    revalidateOnFocus: false,
    refreshInterval: 30_000,
  });
  return typeof data?.count === "number" ? data.count : null;
}

function NavLinks({
  onNavigate,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const nonRepliesCount = useNonRepliesCount();
  return (
    <>
      {NAV.map(({ href, label, icon: Icon, badgeKey }) => {
        const active =
          pathname === href || (href !== "/admin" && pathname.startsWith(href));
        const badgeCount =
          badgeKey === "non-replies" ? nonRepliesCount ?? 0 : 0;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-2 px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors",
              active
                ? "text-convergeo-orange bg-convergeo-orange/10"
                : "text-muted hover:text-ink hover:bg-ink/5"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
            {badgeKey && badgeCount > 0 && (
              <span
                className={cn(
                  "ml-1 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[10px] font-semibold tabular-nums",
                  active
                    ? "bg-convergeo-orange text-white"
                    : "bg-convergeo-red/15 text-convergeo-red"
                )}
                aria-label={`${badgeCount} stuck leads`}
              >
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}

export function AdminNavbar({ actions }: { actions?: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav className="sticky top-0 z-40 bg-canvas/95 backdrop-blur border-b border-line">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex sm:hidden shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 w-9 p-0"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>

            <Link
              href="/"
              className="text-convergeo-orange font-bold text-lg mr-2 sm:mr-6 shrink-0"
            >
              Convergeo
            </Link>

            <div className="hidden sm:flex flex-1 items-center gap-1 overflow-x-auto min-w-0 pb-0.5">
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </div>

            {actions && (
              <div className="flex items-center gap-2 shrink-0 ml-auto">{actions}</div>
            )}
          </div>
        </div>
      </nav>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" size="sm" className="w-[min(100vw-2rem,20rem)] p-0">
          <SheetHeader>
            <SheetTitle className="text-left">Admin</SheetTitle>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-1 pt-2">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );
}
