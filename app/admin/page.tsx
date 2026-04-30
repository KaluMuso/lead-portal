"use client";

import { useState, useSyncExternalStore } from "react";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

const subscribe = (cb: () => void) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const getAuthSnapshot = () =>
  typeof window !== "undefined" &&
  sessionStorage.getItem("convergeo_admin") === "ok";
const getAuthServerSnapshot = () => false;

export default function AdminPage() {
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

  if (!authed) return <AdminLogin onSuccess={() => setOverride(true)} />;
  return <AdminDashboard onSignOut={signOut} />;
}
