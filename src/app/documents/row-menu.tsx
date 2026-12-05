"use client";

import { useEffect, useRef, useState } from "react";

type Props = { label: string; onRename: () => void; onDelete: () => void };

const itemClass = "block w-full px-3 py-2 text-left text-sm hover:bg-app";

export function RowMenu({ label, onRename, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <div ref={root} className={`relative shrink-0 ${open ? "z-20" : "z-10"}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        aria-expanded={open}
        className="btn px-2"
      >
        ⋮
      </button>
      {open && (
        <div className="card absolute right-0 mt-1 w-32 py-1 shadow-md">
          <button type="button" onClick={() => choose(onRename)} className={itemClass}>
            Rename
          </button>
          <button type="button" onClick={() => choose(onDelete)} className={`${itemClass} text-danger`}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
