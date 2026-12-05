"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  IMPORT_EXTENSIONS,
  MAX_IMPORT_BYTES,
  SUPPORTED_TEXT,
  validateUpload,
  warningsKey,
} from "@/lib/import-rules";

export function ImportButton() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      // Checked before reading a huge file into memory.
      if (file.size > MAX_IMPORT_BYTES) throw new Error("File is larger than 2 MB.");
      validateUpload(file.name, new Uint8Array(await file.arrayBuffer()));
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/documents/import", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(60_000),
      }).catch(() => {
        throw new Error("Could not reach the server.");
      });
      // A full load is intended: the target is a route handler, not a page.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (response.status === 401) return window.location.assign("/api/auth/logout");
      const data = (await response.json().catch(() => null)) as
        | { id?: string; warnings?: string[]; error?: string }
        | null;
      if (!response.ok || !data?.id) throw new Error(data?.error ?? "Import failed.");
      if (data.warnings?.length) {
        try {
          sessionStorage.setItem(warningsKey(data.id), JSON.stringify(data.warnings));
        } catch {
          // Storage blocked: the import worked, only the notice is lost.
        }
      }
      // Stay pending until the new page replaces this one.
      router.push(`/documents/${data.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Import failed.");
      setPending(false);
      busy.current = false;
    }
  }

  // Files can be dropped anywhere on the dashboard.
  const onDrag = useEffectEvent((event: DragEvent) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    // Without this the browser opens the file instead.
    event.preventDefault();
    // relatedTarget is null when the drag leaves the window.
    setDragging(event.type === "dragover" || (event.type === "dragleave" && event.relatedTarget !== null));
    const file = event.type === "drop" ? event.dataTransfer.files[0] : undefined;
    if (file) void upload(file);
  });

  useEffect(() => {
    const listener = (event: DragEvent) => onDrag(event);
    const types = ["dragover", "dragleave", "drop"] as const;
    types.forEach((type) => window.addEventListener(type, listener));
    return () => types.forEach((type) => window.removeEventListener(type, listener));
  }, []);

  return (
    <div className="flex flex-col items-start gap-1">
      <input
        ref={input}
        type="file"
        accept={IMPORT_EXTENSIONS.join(",")}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Lets the same file be chosen again after an error.
          event.target.value = "";
          if (file) void upload(file);
        }}
      />
      <button type="button" onClick={() => input.current?.click()} disabled={pending} className="btn">
        {pending ? "Importing..." : "Import file"}
      </button>
      <p className="text-xs text-muted">{dragging ? "Drop the file to import it" : `${SUPPORTED_TEXT}. You can also drop a file here.`}</p>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
