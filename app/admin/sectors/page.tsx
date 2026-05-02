import { SectorsDashboard } from "@/components/admin/SectorsDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Sectors</h1>
        <p className="mt-1 text-sm text-muted">Sector intelligence · scores, triggers, conversion</p>
      </div>
      <SectorsDashboard />
    </div>
  );
}
