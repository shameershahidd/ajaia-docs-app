"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/client-api";
import { emailSchema } from "@/lib/email";
import { SharePeople, type Person, type ShareRole } from "./share-people";

type Props = { documentId: string; title: string; onClose: () => void };
type Access = { owner: { name: string; email: string }; shares: Person[] };

export function ShareDialog({ documentId, title, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [access, setAccess] = useState<Access | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const url = `/api/documents/${documentId}/shares`;

  const load = useCallback(async () => {
    const result = await apiFetch(url, "GET");
    if (result.ok) setAccess(result.data as Access);
    setLoadError(result.ok ? null : result.error);
  }, [url]);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    emailInput.current?.focus();
    // Deferred so no state is set synchronously inside the effect.
    const timer = setTimeout(() => void load());
    return () => clearTimeout(timer);
  }, [load]);

  const setShares = (change: (shares: Person[]) => Person[]) =>
    setAccess((old) => old && { ...old, shares: change(old.shares) });

  async function share(event: FormEvent) {
    event.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setSharing(true);
    setError(null);
    const result = await apiFetch(url, "POST", { email: parsed.data, role });
    setSharing(false);
    if (!result.ok) return setError(result.error);
    const added = result.data as Person;
    setShares((shares) =>
      shares.some((s) => s.userId === added.userId)
        ? shares.map((s) => (s.userId === added.userId ? added : s))
        : [...shares, added],
    );
    setEmail("");
    emailInput.current?.focus();
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="share-title"
      className="card m-auto w-[calc(100%-2rem)] max-w-md p-6 text-ink backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="share-title" className="min-w-0 font-semibold break-words">
          Share &quot;{title}&quot;
        </h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="btn px-2">
          ✕
        </button>
      </div>

      <form onSubmit={(event) => void share(event)} noValidate className="mt-4 flex flex-wrap items-end gap-2">
        <label className="flex min-w-40 flex-1 flex-col gap-1 text-sm font-medium">
          Email
          <input
            ref={emailInput}
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            aria-describedby="share-help"
            aria-invalid={error !== null}
            className="input"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Role
          <select value={role} onChange={(event) => setRole(event.target.value as ShareRole)} className="input">
            <option value="VIEWER">Can view</option>
            <option value="EDITOR">Can edit</option>
          </select>
        </label>
        <button type="submit" disabled={sharing || !access} className="btn btn-primary py-2">
          {sharing ? "Sharing..." : "Share"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <p id="share-help" className="mt-2 text-xs text-muted">
        Demo accounts: bob@ajaia.dev, carol@ajaia.dev
      </p>

      <h3 className="mt-5 text-sm font-semibold">People with access</h3>
      {access ? (
        <SharePeople
          url={url}
          owner={access.owner}
          shares={access.shares}
          setShares={setShares}
          onRemoved={() => emailInput.current?.focus()}
        />
      ) : loadError ? (
        <div className="mt-2 flex items-center gap-2">
          <p role="alert" className="text-sm text-danger">
            {loadError}
          </p>
          <button type="button" onClick={() => void load()} className="btn">
            Retry
          </button>
        </div>
      ) : (
        <p role="status" className="mt-2 text-sm text-muted">
          Loading...
        </p>
      )}
    </dialog>
  );
}
