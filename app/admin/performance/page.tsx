import { PerformanceDashboard } from "@/components/admin/PerformanceDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Performance</h1>
        <p className="mt-1 text-sm text-muted">Email & WhatsApp analytics · A/B prompts · cohorts</p>
      </div>
      <PerformanceDashboard />
    </div>
  );
}
