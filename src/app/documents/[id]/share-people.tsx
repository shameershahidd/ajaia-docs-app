"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client-api";

export type ShareRole = "VIEWER" | "EDITOR";
export type Person = { userId: string; name: string; email: string; role: ShareRole };

type Props = {
  url: string;
  owner: { name: string; email: string };
  shares: Person[];
  setShares: (change: (shares: Person[]) => Person[]) => void;
  onRemoved: () => void;
};

export function SharePeople({ url, owner, shares, setShares, onRemoved }: Props) {
  // One request per person at a time, so a rollback cannot undo a later change.
  const [busy, setBusy] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function send(person: Person, method: "PATCH" | "DELETE", body: unknown, rollback: () => void) {
    setBusy((ids) => [...ids, person.userId]);
    setError(null);
    const result = await apiFetch(`${url}/${person.userId}`, method, body);
    setBusy((ids) => ids.filter((id) => id !== person.userId));
    // Removing someone who is already gone is not a failure.
    if (result.ok || (method === "DELETE" && result.status === 404)) return;
    rollback();
    const action = method === "PATCH" ? "change the role of" : "remove";
    setError(`Could not ${action} ${person.name}. ${result.error}`);
  }

  const setRole = (userId: string, role: ShareRole) =>
    setShares((list) => list.map((s) => (s.userId === userId ? { ...s, role } : s)));

  function changeRole(person: Person, role: ShareRole) {
    setRole(person.userId, role);
    void send(person, "PATCH", { role }, () => setRole(person.userId, person.role));
  }

  function remove(person: Person) {
    const index = shares.findIndex((s) => s.userId === person.userId);
    setShares((list) => list.filter((s) => s.userId !== person.userId));
    onRemoved();
    void send(person, "DELETE", undefined, () => setShares((list) => list.toSpliced(index, 0, person)));
  }

  return (
    <>
      <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto">
        <li className="flex items-center justify-between gap-3 py-2">
          <Identity name={owner.name} email={owner.email} />
          <span className="text-sm text-muted">Owner</span>
        </li>
        {shares.map((person) => (
          <li key={person.userId} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <Identity name={person.name} email={person.email} />
            <div className="flex items-center gap-2">
              <select
                value={person.role}
                disabled={busy.includes(person.userId)}
                onChange={(event) => changeRole(person, event.target.value as ShareRole)}
                aria-label={`Role for ${person.name}`}
                className="input py-1"
              >
                <option value="VIEWER">Can view</option>
                <option value="EDITOR">Can edit</option>
              </select>
              <button
                type="button"
                disabled={busy.includes(person.userId)}
                onClick={() => remove(person)}
                aria-label={`Remove ${person.name}`}
                className="btn"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}

function Identity({ name, email }: { name: string; email: string }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium">{name}</p>
      <p className="truncate text-sm text-muted">{email}</p>
    </div>
  );
}
