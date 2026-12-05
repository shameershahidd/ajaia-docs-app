"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { apiFetch } from "@/lib/client-api";

const CONFLICT_MESSAGE = "This document was changed elsewhere. Refresh to see the latest.";

type Props = {
  id: string;
  title: string;
  version: number;
  /** Leaves rename mode; the message is shown on the row. */
  onDone: (error: string | null) => void;
};

export function RenameForm({ id, title, version, onDone }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(title);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, startTransition] = useTransition();
  const pending = saving || refreshing;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const next = value.trim();
    if (next === title) return onDone(null);
    if (!next) return setError("Title cannot be empty.");

    setSaving(true);
    setError(null);
    const result = await apiFetch(`/api/documents/${id}`, "PATCH", { title: next, baseVersion: version });
    // No retry: closing the form restores the title this page loaded.
    if (result.status === 409) return onDone(CONFLICT_MESSAGE);
    if (!result.ok) {
      setSaving(false);
      setError(result.error);
      return;
    }
    // Close only once the refreshed list arrives, so the old title does not flash.
    startTransition(() => {
      router.refresh();
      onDone(null);
    });
  }

  return (
    <form onSubmit={(event) => void save(event)} className="relative flex flex-col gap-1">
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pending) onDone(null);
        }}
        onFocus={(event) => event.target.select()}
        autoFocus
        readOnly={pending}
        maxLength={200}
        aria-label="Document title"
        className="input w-full py-1"
      />
      <p role="status" className="text-xs text-muted">
        {pending ? "Saving..." : "Enter to save, Escape to cancel"}
      </p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
