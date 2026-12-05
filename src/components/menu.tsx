"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

export type MenuItem = { label: string; onSelect: () => void; danger?: boolean };

type Props = {
  /** Accessible name when the trigger content is only a symbol. */
  label?: string;
  trigger: ReactNode;
  triggerClass?: string;
  triggerRef?: Ref<HTMLButtonElement>;
  items: MenuItem[];
};

/** A button that discloses a short list of actions. */
export function Menu({ label, trigger, triggerClass = "btn", triggerRef, items }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const buttons = () => [...root.current!.querySelectorAll<HTMLButtonElement>("[data-item]")];
    buttons()[0]?.focus();
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        root.current?.querySelector("button")?.focus();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const list = buttons();
        const step = event.key === "ArrowDown" ? 1 : -1;
        const index = list.indexOf(document.activeElement as HTMLButtonElement);
        list[(index + step + list.length) % list.length]?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`relative shrink-0 ${open ? "z-20" : "z-10"}`}
      // Tabbing out closes the menu.
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={label}
        aria-expanded={open}
        className={triggerClass}
      >
        {trigger}
      </button>
      {open && (
        <div className="card absolute right-0 mt-1 w-44 py-1 shadow-md">
          {items.map((item) => (
            <button
              key={item.label}
              data-item
              type="button"
              onClick={() => {
                setOpen(false);
                // Focus the trigger first, so an item that opens nothing leaves focus here.
                root.current?.querySelector("button")?.focus();
                item.onSelect();
              }}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-app ${item.danger ? "text-danger" : ""}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
