"use client";

import useSWR, { mutate as globalMutate } from "swr";
import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Loader2, RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Lead } from "@/lib/supabase";

const fetcher = async (url: string) => {
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

const SECTORS = [
  "agriculture",
  "construction",
  "education",
  "finance",
  "food_and_beverage",
  "healthcare",
  "hospitality",
  "information_technology",
  "logistics_transport",
  "manufacturing",
  "media_advertising",
  "mining",
  "ngo_non_profit",
  "printing_services",
  "professional_services",
  "real_estate",
  "religious",
  "retail",
  "telecom",
  "tourism_travel",
  "utilities",
  "wholesale",
  "other",
];

type FormState = {
  company_name: string;
  trading_name: string;
  contact_email: string;
  phone: string;
  whatsapp: string;
  website: string;
  facebook: string;
  sector: string;
  primary_city: string;
  primary_province: string;
  summary: string;
  personalized_hook: string;
};

const FIELDS: (keyof FormState)[] = [
  "company_name",
  "trading_name",
  "contact_email",
  "phone",
  "whatsapp",
  "website",
  "facebook",
  "sector",
  "primary_city",
  "primary_province",
  "summary",
  "personalized_hook",
];

function toForm(lead: Lead): FormState {
  return {
    company_name: lead.company_name ?? "",
    trading_name: lead.trading_name ?? "",
    contact_email: lead.contact_email ?? "",
    phone: lead.phone ?? "",
    whatsapp: lead.whatsapp ?? "",
    website: lead.website ?? "",
    facebook: lead.facebook ?? "",
    sector: lead.sector ?? "",
    primary_city: lead.primary_city ?? "",
    primary_province: lead.primary_province ?? "",
    summary: lead.summary ?? "",
    personalized_hook: lead.personalized_hook ?? "",
  };
}

const inputCls =
  "w-full bg-elevated border border-line rounded-md px-3 py-2 text-sm text-ink placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/40 focus:border-transparent";
const labelCls = "block text-xs uppercase tracking-wider text-muted mb-1";

export function EditLeadModal({
  leadId,
  open,
  onClose,
  onSaved,
}: {
  leadId: number | null;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const { data, isLoading } = useSWR<{ lead: Lead }>(
    open && leadId !== null ? `/api/admin/leads/${leadId}` : null,
    fetcher,
    { revalidateOnFocus: false }
  );
  const lead = data?.lead;

  const [form, setForm] = useState<FormState | null>(null);
  const [original, setOriginal] = useState<FormState | null>(null);
  const [restart, setRestart] = useState(false);
  const [restartTouched, setRestartTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seededFor, setSeededFor] = useState<number | null>(null);

  // Seed the form when a lead opens; reset when the modal closes. Render-time
  // state adjustment (not an effect) so edits are never clobbered mid-typing.
  if (open && lead && seededFor !== lead.id) {
    const f = toForm(lead);
    setForm(f);
    setOriginal(f);
    setRestart(false);
    setRestartTouched(false);
    setError(null);
    setSeededFor(lead.id);
  } else if (!open && seededFor !== null) {
    setSeededFor(null);
    setForm(null);
    setOriginal(null);
  }

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((prev) => (prev ? { ...prev, [k]: v } : prev));
    // Changing the email arms "restart outreach" unless the user chose otherwise.
    if (k === "contact_email" && !restartTouched && original) {
      setRestart(v.trim().toLowerCase() !== (original.contact_email || "").toLowerCase());
    }
  };

  const dirtyFields = form && original
    ? FIELDS.filter((f) => form[f].trim() !== original[f].trim())
    : [];
  const emailChanged = dirtyFields.includes("contact_email");
  const canSave = !!form && (dirtyFields.length > 0 || restart) && !submitting;

  const submit = async () => {
    if (!form || leadId === null) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = { restart_outreach: restart };
      for (const f of dirtyFields) payload[f] = form[f].trim() || null;
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to save");
      // Refresh the detail sheet (shared SWR key) as well as the caller's list.
      void globalMutate(`/api/admin/leads/${leadId}`);
      onSaved?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    if (submitting) return;
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={close}
        >
          <m.div
            initial={{ scale: 0.95, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="bg-canvas border border-line rounded-2xl shadow-elevated w-full min-w-0 max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur border-b border-line px-6 py-3 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-ink">Edit lead</h2>
                <p className="text-xs text-muted mt-0.5 truncate">
                  {lead
                    ? `#${lead.id} · ${lead.trading_name || lead.company_name || "Unknown"}`
                    : "Loading…"}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="p-2 hover:bg-elevated rounded-md transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4 text-muted" />
              </button>
            </div>

            <div className="px-6 pt-4 pb-2 overflow-y-auto min-h-0">
              {isLoading || !form ? (
                <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading lead…
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="min-w-0">
                      <label className={labelCls}>Company name</label>
                      <input
                        value={form.company_name}
                        onChange={(e) => update("company_name", e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Trading name</label>
                      <input
                        value={form.trading_name}
                        onChange={(e) => update("trading_name", e.target.value)}
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0">
                      <label className={labelCls}>
                        Email{emailChanged ? " · changed" : ""}
                      </label>
                      <input
                        type="email"
                        value={form.contact_email}
                        onChange={(e) => update("contact_email", e.target.value)}
                        placeholder="info@company.zm"
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Phone</label>
                      <input
                        value={form.phone}
                        onChange={(e) => update("phone", e.target.value)}
                        placeholder="+260977000000"
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0">
                      <label className={labelCls}>WhatsApp</label>
                      <input
                        value={form.whatsapp}
                        onChange={(e) => update("whatsapp", e.target.value)}
                        placeholder="+260977000000"
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Website</label>
                      <input
                        value={form.website}
                        onChange={(e) => update("website", e.target.value)}
                        placeholder="https://company.zm"
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0">
                      <label className={labelCls}>Facebook</label>
                      <input
                        value={form.facebook}
                        onChange={(e) => update("facebook", e.target.value)}
                        placeholder="https://facebook.com/..."
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Sector</label>
                      <select
                        value={form.sector}
                        onChange={(e) => update("sector", e.target.value)}
                        className={inputCls}
                      >
                        {form.sector && !SECTORS.includes(form.sector) && (
                          <option value={form.sector}>
                            {form.sector.replace(/_/g, " ")}
                          </option>
                        )}
                        {SECTORS.map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="min-w-0">
                      <label className={labelCls}>City</label>
                      <input
                        value={form.primary_city}
                        onChange={(e) => update("primary_city", e.target.value)}
                        placeholder="Lusaka"
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Province</label>
                      <input
                        value={form.primary_province}
                        onChange={(e) => update("primary_province", e.target.value)}
                        placeholder="Lusaka"
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0 md:col-span-2">
                      <label className={labelCls}>Summary</label>
                      <textarea
                        value={form.summary}
                        onChange={(e) => update("summary", e.target.value)}
                        rows={3}
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0 md:col-span-2">
                      <label className={labelCls}>Personalized hook</label>
                      <textarea
                        value={form.personalized_hook}
                        onChange={(e) => update("personalized_hook", e.target.value)}
                        rows={2}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <label
                    className="mt-4 flex items-start gap-3 rounded-lg border border-line bg-elevated/60 px-4 py-3 cursor-pointer"
                    htmlFor="restart-outreach"
                  >
                    <input
                      id="restart-outreach"
                      type="checkbox"
                      checked={restart}
                      onChange={(e) => {
                        setRestart(e.target.checked);
                        setRestartTouched(true);
                      }}
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                        <RotateCw className="h-3.5 w-3.5 text-convergeo-orange" />
                        Restart outreach
                      </span>
                      <span className="block mt-0.5 text-xs text-muted">
                        Resets status to Awaiting Approval and clears the email check, so the
                        lead re-enters the approval queue and the sequence starts over.
                        {emailChanged ? " Recommended since the email changed." : ""}
                      </span>
                    </span>
                  </label>

                  {error && (
                    <div className="mt-4 bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-400 px-3 py-2 rounded-md text-sm">
                      {error}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="shrink-0 flex justify-end gap-2 px-6 py-4 border-t border-line bg-canvas">
              <Button variant="ghost" size="sm" onClick={close} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" disabled={!canSave} onClick={submit}>
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {submitting ? "Saving…" : restart ? "Save & restart outreach" : "Save changes"}
              </Button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
