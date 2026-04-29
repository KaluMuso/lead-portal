"use client";

import { useEffect, useState } from "react";

type AdminLead = {
  id: number;
  access_token: string;
  company_name: string | null;
  sector: string | null;
  primary_city: string | null;
  contact_email: string | null;
  digital_score: number | null;
  pipeline_status: string | null;
  email_verification_status: string | null;
  last_enriched_at: string | null;
};

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("convergeo_admin") === "ok") {
      setAuthed(true);
      void fetchLeads();
    }
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const resp = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (resp.ok) {
      sessionStorage.setItem("convergeo_admin", "ok");
      setAuthed(true);
      void fetchLeads();
    } else {
      setError("Wrong password");
    }
  }

  async function fetchLeads() {
    setLoading(true);
    const resp = await fetch("/api/admin/leads");
    if (resp.ok) {
      const data = await resp.json();
      setLeads(data.leads || []);
    }
    setLoading(false);
  }

  if (!authed) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <form onSubmit={login} className="bg-white border border-convergeo-line rounded-xl p-8 w-full max-w-sm">
          <h1 className="text-xl font-semibold mb-4">Convergeo admin</h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-convergeo-line rounded-lg px-3 py-2 mb-3"
            autoFocus
          />
          {error && <div className="text-red-600 text-sm mb-3">{error}</div>}
          <button
            type="submit"
            className="w-full bg-convergeo-orange text-white rounded-lg px-4 py-2 hover:opacity-90"
          >
            Sign in
          </button>
        </form>
      </main>
    );
  }

  const filtered = filter
    ? leads.filter((l) =>
        [l.company_name, l.sector, l.primary_city, l.contact_email, l.pipeline_status]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(filter.toLowerCase()))
      )
    : leads;

  return (
    <main className="min-h-screen px-6 py-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Lead admin</h1>
            <p className="text-sm text-convergeo-muted">
              {leads.length} leads · {leads.filter((l) => l.pipeline_status === "sent").length} sent ·{" "}
              {leads.filter((l) => l.pipeline_status === "awaiting_approval").length} awaiting
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search company, sector, city, email…"
              className="border border-convergeo-line rounded-lg px-3 py-2 text-sm w-72"
            />
            <button
              onClick={() => fetchLeads()}
              className="border border-convergeo-line rounded-lg px-3 py-2 text-sm hover:bg-white"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center text-convergeo-muted py-12">Loading…</div>
        ) : (
          <div className="bg-white border border-convergeo-line rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-convergeo-stone border-b border-convergeo-line">
                <tr className="text-left text-xs uppercase tracking-wider text-convergeo-muted">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Sector</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Email check</th>
                  <th className="px-4 py-3">Link</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-b border-convergeo-line last:border-b-0 hover:bg-convergeo-stone">
                    <td className="px-4 py-3 tabular-nums">{l.id}</td>
                    <td className="px-4 py-3">{l.company_name}</td>
                    <td className="px-4 py-3 text-convergeo-muted">{l.sector}</td>
                    <td className="px-4 py-3 text-convergeo-muted">{l.primary_city}</td>
                    <td className="px-4 py-3 text-convergeo-muted">{l.contact_email || "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{l.digital_score ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-1 rounded bg-convergeo-stone">{l.pipeline_status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-convergeo-muted">{l.email_verification_status}</td>
                    <td className="px-4 py-3">
                      <a
                        href={`/lead/${l.access_token}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-convergeo-orange hover:underline text-xs"
                      >
                        view →
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center text-convergeo-muted py-12">No leads match.</div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
