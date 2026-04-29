export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold mb-4">Lead not found</h1>
        <p className="text-convergeo-muted mb-6">
          The link you followed has expired or doesn&apos;t match a record in our system. If you
          received this URL from Convergeo, double-check it or reply to the original email.
        </p>
        <a className="text-sm text-convergeo-orange hover:underline" href="https://vergeo.company">
          Convergeo home →
        </a>
      </div>
    </main>
  );
}
