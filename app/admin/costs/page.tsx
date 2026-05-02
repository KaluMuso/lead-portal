import { CostTab } from "@/components/admin/CostTab";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Costs</h1>
        <p className="mt-1 text-sm text-muted">Inference spend · QEV · backlog · ROI framing</p>
      </div>
      <CostTab />
    </div>
  );
}
