"use client";

import { useRef, useState } from "react";
import { ShareDialog } from "./share-dialog";

export function ShareButton({ documentId, title }: { documentId: string; title: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="btn btn-primary">
        Share
      </button>
      {open && (
        <ShareDialog
          documentId={documentId}
          title={title}
          onClose={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      )}
    </>
  );
}
