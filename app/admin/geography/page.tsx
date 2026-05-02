import { GeographyDashboard } from "@/components/admin/GeographyDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Geography</h1>
        <p className="mt-1 text-sm text-muted">Where leads live · cities and provincial coverage</p>
      </div>
      <GeographyDashboard />
    </div>
  );
}
