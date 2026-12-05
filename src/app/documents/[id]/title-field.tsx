"use client";

import { useRef, useState } from "react";
import { titleSchema } from "@/lib/title";

type Props = { title: string; editable: boolean; onCommit: (title: string) => void };

export function TitleField({ title, editable, onCommit }: Props) {
  // Non-null only while there is uncommitted typing.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reverting = useRef(false);

  if (!editable) return <h1 className="truncate px-2 text-lg font-semibold">{title}</h1>;

  function commit() {
    const value = draft;
    setDraft(null);
    if (reverting.current || value === null) {
      reverting.current = false;
      return;
    }
    const parsed = titleSchema.safeParse(value);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (parsed.data !== title) onCommit(parsed.data);
  }

  return (
    <>
      <input
        value={draft ?? title}
        onChange={(event) => {
          setError(null);
          setDraft(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          const input = event.currentTarget;
          if (event.key === "Enter") input.blur();
          if (event.key === "Escape") {
            reverting.current = true;
            setError(null);
            input.blur();
          }
          // Commit first, so the window's Cmd/Ctrl+S handler saves this title too.
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") commit();
        }}
        maxLength={200}
        aria-label="Document title"
        className="w-full rounded-md border border-transparent px-2 py-1 text-lg font-semibold hover:border-line"
      />
      {error && (
        <p role="alert" className="px-2 text-xs text-danger">
          {error}
        </p>
      )}
    </>
  );
}
