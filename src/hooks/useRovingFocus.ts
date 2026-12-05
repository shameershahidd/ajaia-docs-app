"use client";

import { useEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";

const ITEMS = "button:not(:disabled), select";

/** Toolbar keyboard pattern: one tab stop, arrow keys, Home and End move within. */
export function useRovingFocus() {
  const ref = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLElement | null>(null);

  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])];

  function setTabStop(target?: HTMLElement) {
    const list = items();
    if (target) current.current = target;
    const stop = current.current && list.includes(current.current) ? current.current : list[0];
    for (const item of list) item.tabIndex = item === stop ? 0 : -1;
  }

  // Every render: buttons become enabled and disabled as the document changes.
  useEffect(() => setTabStop());

  function onKeyDown(event: KeyboardEvent) {
    const list = items();
    const index = list.indexOf(event.target as HTMLElement);
    const next = {
      ArrowRight: (index + 1) % list.length,
      ArrowLeft: (index - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    }[event.key];
    if (index < 0 || next === undefined) return;
    event.preventDefault();
    list[next].focus();
  }

  return { ref, onKeyDown, onFocus: (event: FocusEvent) => setTabStop(event.target as HTMLElement) };
}
