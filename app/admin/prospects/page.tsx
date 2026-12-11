import { ProspectsPage } from "@/components/admin/ProspectsPage";

export default function AdminProspectsPage() {
  return (
    <div className="space-y-2">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Vendor prospects</h1>
        <p className="mt-1 text-sm text-muted">
          Approve-first outreach. Nothing is sent automatically: WhatsApp opens a 1:1 chat for you to send yourself.
        </p>
      </div>
      <ProspectsPage />
    </div>
  );
}
