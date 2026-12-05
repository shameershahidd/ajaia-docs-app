import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="card flex w-full max-w-sm flex-col items-start gap-3 p-8">
        <h1 className="text-xl font-semibold">Page not found</h1>
        <p className="text-sm text-muted">It does not exist, or you do not have access to it.</p>
        <Link href="/documents" className="btn btn-primary">
          Back to documents
        </Link>
      </div>
    </main>
  );
}
