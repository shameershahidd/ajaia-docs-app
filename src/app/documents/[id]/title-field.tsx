"use client";

import { useRef, useState } from "react";
import { titleSchema } from "@/lib/title";

type Props = { title: string; editable: boolean; onCommit: (title: string) => void };

export function TitleField({ title, editable, onCommit }: Props) {
  // Non-null only while there is uncommitted typing.
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reverting = useRef(false);

  if (!editable) return <h1 className="max-w-[400px] truncate px-2 text-lg font-semibold">{title}</h1>;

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
      {/* The hidden copy of the text gives the grid cell, and so the input, its width. */}
      <div className="grid w-fit max-w-full grid-cols-[minmax(0,max-content)] sm:max-w-[400px]">
        <span aria-hidden className="invisible col-start-1 row-start-1 h-0 overflow-hidden border border-transparent px-2 text-lg font-semibold whitespace-pre">
          {(draft ?? title) || " "}
        </span>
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
          size={1}
          className="col-start-1 row-start-1 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 py-0.5 text-lg font-semibold text-ellipsis hover:border-line focus:border-accent"
        />
      </div>
      {error && (
        <p role="alert" className="px-2 text-xs text-danger">
          {error}
        </p>
      )}
    </>
  );
}
