import { FunnelDashboard } from "@/components/admin/FunnelDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Funnel</h1>
        <p className="mt-1 text-sm text-muted">Enrichment → revenue journey · drop-offs and timing</p>
      </div>
      <FunnelDashboard />
    </div>
  );
}
