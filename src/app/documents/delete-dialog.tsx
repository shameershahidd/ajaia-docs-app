"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/client-api";

type Props = { id: string; title: string; onClose: () => void };

export function DeleteDialog({ id, title, onClose }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  async function confirm() {
    setPending(true);
    setError(null);
    const result = await apiFetch(`/api/documents/${id}`, "DELETE");
    // 404 means it is already gone. The row, and this dialog, unmount on refresh.
    if (result.ok || result.status === 404) return router.refresh();
    setPending(false);
    setError(result.error);
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby={`delete-${id}`}
      onCancel={(event) => {
        if (pending) event.preventDefault();
      }}
      className="card m-auto w-full max-w-sm p-6 text-ink backdrop:bg-black/40"
    >
      <h3 id={`delete-${id}`} className="font-semibold">Delete document?</h3>
      <p className="mt-2 text-sm break-words text-muted">
        &quot;{title}&quot; will be permanently deleted for everyone it is shared with.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={() => dialog.current?.close()} disabled={pending} className="btn">
          Cancel
        </button>
        <button type="button" onClick={() => void confirm()} disabled={pending} className="btn btn-danger">
          {pending ? "Deleting..." : "Delete"}
        </button>
      </div>
    </dialog>
  );
}
