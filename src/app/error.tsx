"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div role="alert" className="card flex w-full max-w-sm flex-col items-start gap-3 p-8">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted">The page could not be loaded. Please try again.</p>
        <button type="button" onClick={() => retry()} className="btn btn-primary">
          Try again
        </button>
      </div>
    </main>
  );
}
