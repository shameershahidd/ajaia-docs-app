"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/lib/access";
import { SaveQueue, type Doc, type Fields, type SaveRequest, type SaveState } from "@/lib/save-queue";

const TIMEOUT_MS = 15_000;

// Not apiFetch: its redirect on 401 would throw away unsaved text.
async function patchDocument(id: string, body: SaveRequest) {
  const response = await fetch(`/api/documents/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: response.status, data: (await response.json().catch(() => null)) as unknown };
}

type Options = {
  id: string;
  role: Role;
  initial: Doc;
  enabled: boolean;
  onRemote: (fields: Fields) => void;
};

export function useAutosave({ id, role, initial, enabled, onRemote }: Options) {
  const [state, setState] = useState<SaveState>({ status: "saved" });
  // Created once: `initial` and `onRemote` are read on first render only.
  const [queue] = useState(
    () => new SaveQueue({ initial, onRemote, onState: setState, send: (body) => patchDocument(id, body) }),
  );

  // The browser's Back button can restore this page from the router cache with old content.
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/documents/${id}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const doc = response.ok ? ((await response.json()) as Doc & { role: Role }) : null;
        // Signed out, revoked, or a different role: let the server render the page again.
        const changed = response.status === 401 || response.status === 404 || (doc && doc.role !== role);
        if (changed && !queue.hasUnsaved()) window.location.reload();
        else if (doc) queue.adopt(doc);
      })
      // Best effort: a stale save is still caught by the version check.
      .catch(() => {});
    return () => controller.abort();
  }, [id, role, queue]);

  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      // Shift is excluded: Cmd/Ctrl+Shift+S is strikethrough.
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void queue.flush();
      }
    }
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (queue.hasUnsaved()) event.preventDefault();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeunload", onBeforeUnload);
      // Best effort when leaving without the guard, such as the browser Back button.
      if (queue.hasUnsaved()) void queue.flush().finally(() => queue.stop());
    };
  }, [queue, enabled]);

  return { state, queue };
}
