import { LeadsTab } from "@/components/admin/LeadsTab";

export default function AdminLeadsPage() {
  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Leads</h1>
        <p className="mt-1 text-sm text-muted">Full registry · filters, bulk actions, CSV export</p>
      </div>
      <LeadsTab />
    </div>
  );
}
