"use client";

import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Loader2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

const SECTORS = [
  "agriculture",
  "construction",
  "education",
  "finance",
  "healthcare",
  "hospitality",
  "information_technology",
  "manufacturing",
  "media",
  "non_profit",
  "professional_services",
  "real_estate",
  "religious",
  "retail",
  "transport_logistics",
  "utilities",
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
  address: string;
  primary_city: string;
  primary_province: string;
  sector: string;
  organization_type: string;
  notes: string;
};

const EMPTY_FORM: FormState = {
  company_name: "",
  trading_name: "",
  contact_email: "",
  phone: "",
  whatsapp: "",
  website: "",
  facebook: "",
  address: "",
  primary_city: "Lusaka",
  primary_province: "Lusaka",
  sector: "other",
  organization_type: "Ltd",
  notes: "",
};

const inputCls =
  "w-full bg-elevated border border-line rounded-md px-3 py-2 text-sm text-ink placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-convergeo-orange/40 focus:border-transparent";
const labelCls = "block text-xs uppercase tracking-wider text-muted mb-1";

export function AddLeadModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: number) => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ id: number } | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/add-lead-manual", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setSuccess({ id: data.id });
      onCreated?.(data.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSuccess(null);
    setError(null);
    setForm(EMPTY_FORM);
  };

  const close = () => {
    if (submitting) return;
    onClose();
    setTimeout(reset, 200);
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
                <h2 className="text-lg font-semibold text-ink">Add lead manually</h2>
                {form.company_name.trim() ? (
                  <p className="text-xs text-muted mt-0.5 truncate">
                    {form.company_name.trim()}
                    {form.contact_email.trim() ? ` · ${form.contact_email.trim()}` : ""}
                  </p>
                ) : (
                  <p className="text-xs text-muted mt-0.5">
                    Runs through the same enrichment pipeline as a Yellow Pages lead.
                  </p>
                )}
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

            {success ? (
              <div className="p-10 text-center overflow-y-auto min-h-0">
                <div className="text-4xl mb-3">🎯</div>
                <h3 className="text-lg font-semibold text-ink mb-2">
                  Lead #{success.id} queued
                </h3>
                <p className="text-sm text-muted mb-6 max-w-sm mx-auto">
                  Enrichment is running. A Telegram approval card will appear in
                  about 30–60 seconds once the agent finishes.
                </p>
                <div className="flex justify-center gap-2">
                  <Button variant="secondary" size="sm" onClick={close}>
                    Done
                  </Button>
                  <Button variant="primary" size="sm" onClick={reset}>
                    Add another
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="px-6 pt-4 pb-2 overflow-y-auto min-h-0">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="min-w-0">
                      <label className={labelCls}>Company name *</label>
                      <input
                        value={form.company_name}
                        onChange={(e) => update("company_name", e.target.value)}
                        placeholder="e.g. Sunset Logistics Ltd"
                        className={inputCls}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className={labelCls}>Trading name (optional)</label>
                      <input
                        value={form.trading_name}
                        onChange={(e) => update("trading_name", e.target.value)}
                        placeholder="e.g. BLC, BUK Trucks"
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0">
                      <label className={labelCls}>Email</label>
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
                      <label className={labelCls}>Sector</label>
                      <select
                        value={form.sector}
                        onChange={(e) => update("sector", e.target.value)}
                        className={inputCls}
                      >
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

                    <div className="min-w-0 md:col-span-2">
                      <label className={labelCls}>Facebook</label>
                      <input
                        value={form.facebook}
                        onChange={(e) => update("facebook", e.target.value)}
                        placeholder="https://facebook.com/..."
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0 md:col-span-2">
                      <label className={labelCls}>Address</label>
                      <input
                        value={form.address}
                        onChange={(e) => update("address", e.target.value)}
                        placeholder="Plot 123, Independence Ave, Lusaka"
                        className={inputCls}
                      />
                    </div>

                    <div className="min-w-0 md:col-span-2">
                      <label className={labelCls}>Notes</label>
                      <textarea
                        value={form.notes}
                        onChange={(e) => update("notes", e.target.value)}
                        placeholder="Where did you meet this lead? Any context the agent should know…"
                        rows={3}
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="mt-4 bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-400 px-3 py-2 rounded-md text-sm">
                      {error}
                    </div>
                  )}
                </div>

                <div className="shrink-0 flex justify-end gap-2 px-6 py-4 border-t border-line bg-canvas">
                  <Button variant="ghost" size="sm" onClick={close} disabled={submitting}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!form.company_name.trim() || submitting}
                    onClick={submit}
                  >
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {submitting ? "Queuing…" : "Add lead"}
                  </Button>
                </div>
              </>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

export function AddLeadButton({ onCreated }: { onCreated?: (id: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={() => setOpen(true)}
        className="hidden sm:inline-flex"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add lead</span>
      </Button>
      <Button
        variant="primary"
        size="sm"
        onClick={() => setOpen(true)}
        className="sm:hidden h-9 w-9 p-0"
        aria-label="Add lead"
      >
        <Plus className="h-4 w-4" />
      </Button>
      <AddLeadModal open={open} onClose={() => setOpen(false)} onCreated={onCreated} />
    </>
  );
}
