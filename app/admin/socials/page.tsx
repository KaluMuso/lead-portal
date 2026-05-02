import { SocialsDashboard } from "@/components/admin/SocialsDashboard";

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Socials</h1>
        <p className="mt-1 text-sm text-muted">Social-presence intelligence · coverage and gaps</p>
      </div>
      <SocialsDashboard />
    </div>
  );
}
