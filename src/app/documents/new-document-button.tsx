"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/client-api";

export function NewDocumentButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setPending(true);
    setError(null);
    const result = await apiFetch("/api/documents", "POST");
    if (result.ok) {
      // Stay pending until the new page replaces this one.
      router.push(`/documents/${(result.data as { id: string }).id}`);
      return;
    }
    setPending(false);
    setError(result.error);
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" onClick={() => void create()} disabled={pending} className="btn btn-primary">
        {pending ? "Creating..." : "New document"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
