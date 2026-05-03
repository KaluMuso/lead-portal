"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { AddLeadButton } from "@/components/admin/AddLeadModal";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { pageContainer } from "@/lib/motion";
import { m } from "framer-motion";

const subscribe = (cb: () => void) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const getAuthSnapshot = () =>
  typeof window !== "undefined" &&
  sessionStorage.getItem("convergeo_admin") === "ok";
const getAuthServerSnapshot = () => false;

export function AdminLayoutShell({ children }: { children: ReactNode }) {
  const sessionAuthed = useSyncExternalStore(
    subscribe,
    getAuthSnapshot,
    getAuthServerSnapshot
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const authed = override ?? sessionAuthed;

  function signOut() {
    sessionStorage.removeItem("convergeo_admin");
    document.cookie = "convergeo_admin=; path=/; max-age=0";
    setOverride(false);
  }

  if (!authed) {
    return <AdminLogin onSuccess={() => setOverride(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <AdminNavbar
        actions={
          <>
            <AddLeadButton />
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
              <LogOut className="h-3.5 w-3.5 sm:mr-1" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </>
        }
      />

      <main className="flex-1 max-w-screen-2xl w-full mx-auto px-4 sm:px-6 py-6 min-w-0">
        <m.div initial="hidden" animate="visible" variants={pageContainer}>
          {children}
        </m.div>
      </main>
    </div>
  );
}
