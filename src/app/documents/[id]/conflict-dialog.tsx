"use client";

import { useEffect, useRef } from "react";

type Props = { onLoadLatest: () => void; onKeepMine: () => void };

export function ConflictDialog({ onLoadLatest, onKeepMine }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="conflict-title"
      // A choice is required. Chrome can close on a second Escape anyway, so reopen.
      onCancel={(event) => event.preventDefault()}
      onClose={(event) => event.currentTarget.isConnected && event.currentTarget.showModal()}
      className="card m-auto w-full max-w-sm p-6 text-ink backdrop:bg-black/40"
    >
      <h2 id="conflict-title" className="font-semibold">
        This document was changed somewhere else.
      </h2>
      <p className="mt-2 text-sm text-muted">
        Loading the latest version discards your unsaved changes. Keeping yours overwrites what you changed.
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onLoadLatest} className="btn">
          Load latest version
        </button>
        <button type="button" onClick={onKeepMine} className="btn btn-primary">
          Keep my version
        </button>
      </div>
    </dialog>
  );
}
