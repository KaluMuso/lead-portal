import { SourcesDashboard } from "@/components/admin/SourcesDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Sources</h1>
        <p className="mt-1 text-sm text-muted">Which channel sourced each lead · quality & ROI</p>
      </div>
      <SourcesDashboard />
    </div>
  );
}
