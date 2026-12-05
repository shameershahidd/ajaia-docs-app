"use client";

import { useEffect, useState } from "react";
import { warningsKey } from "@/lib/import-rules";

/** Shows the warnings from an import once: reading them removes them. */
export function ImportNotice({ documentId }: { documentId: string }) {
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    // Deferred so a cancelled effect does not consume the warnings.
    const timer = setTimeout(() => {
      try {
        const stored = sessionStorage.getItem(warningsKey(documentId));
        if (!stored) return;
        sessionStorage.removeItem(warningsKey(documentId));
        setWarnings(JSON.parse(stored) as string[]);
      } catch {
        // Storage blocked or unreadable: no notice.
      }
    });
    return () => clearTimeout(timer);
  }, [documentId]);

  if (warnings.length === 0) return null;

  return (
    <div role="status" className="flex items-start justify-center gap-4 border-b border-line bg-accent-soft px-4 py-2 text-sm print:hidden">
      <div>
        <p className="font-medium">Imported with changes:</p>
        <ul className="list-disc pl-5">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
      <button type="button" onClick={() => setWarnings([])} className="btn">
        Dismiss
      </button>
    </div>
  );
}
