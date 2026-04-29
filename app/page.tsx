export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold mb-4">Convergeo Lead Portal</h1>
        <p className="text-convergeo-muted mb-6">
          This is a private portal. If you received a link from us, open it directly to view what
          we&apos;ve learned about your business.
        </p>
        <a
          href="/admin"
          className="inline-block text-sm text-convergeo-orange hover:underline"
        >
          Admin sign-in →
        </a>
      </div>
    </main>
  );
}
