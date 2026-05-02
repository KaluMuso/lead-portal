import { OverviewDashboard } from "@/components/admin/OverviewDashboard";

export default function AdminOverviewPage() {
  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted">
          Pipeline health, enrichment trends, and verification mix · Convergeo LIE
        </p>
      </div>
      <OverviewDashboard />
    </div>
  );
}
