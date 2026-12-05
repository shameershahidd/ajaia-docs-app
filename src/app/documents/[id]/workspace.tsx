"use client";

import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/access";
import { useAutosave } from "@/hooks/useAutosave";
import type { Doc, Fields } from "@/lib/save-queue";
import { ConflictDialog } from "./conflict-dialog";
import { DocumentEditor } from "./document-editor";
import { ImportNotice } from "./import-notice";
import { TopBar } from "./top-bar";

type Props = { id: string; initial: Doc; role: Role; editable: boolean; userName: string; importedFrom: string | null };

export function Workspace({ id, initial, role, editable, userName, importedFrom }: Props) {
  const [title, setTitle] = useState(initial.title);
  // A new revision remounts the editor, which also clears undo history.
  const [body, setBody] = useState({ content: initial.content, revision: 0 });

  // The newest HTML, for downloads. A ref, so typing does not re-render the page.
  const html = useRef(initial.content);

  // Follows renames; the server sets the same title on load.
  useEffect(() => {
    document.title = `${title} - Ajaia Docs`;
  }, [title]);

  function applyRemote({ title, content }: Fields) {
    if (title !== undefined) setTitle(title);
    if (content !== undefined) html.current = content;
    if (content !== undefined) setBody((old) => ({ content, revision: old.revision + 1 }));
  }

  const { state, queue } = useAutosave({ id, role, initial, enabled: editable, onRemote: applyRemote });
  const lostAccess = state.status === "forbidden";
  const canType = editable && !lostAccess && state.status !== "expired";

  async function beforeLeave() {
    if (!editable || (await queue.flush())) return true;
    return window.confirm("Your changes could not be saved. Leave anyway?");
  }

  return (
    <>
      <TopBar
        documentId={id}
        getHtml={() => html.current}
        title={title}
        onTitle={(next) => {
          setTitle(next);
          queue.edit({ title: next });
          void queue.flush();
        }}
        role={role}
        editable={canType}
        save={editable ? state : null}
        onRetry={() => void queue.flush()}
        userName={userName}
        hasUnsaved={() => queue.hasUnsaved()}
        beforeLeave={beforeLeave}
      />
      {importedFrom && (
        <p className="px-4 pt-2 text-xs break-all text-muted print:hidden">Imported from {importedFrom}</p>
      )}
      <ImportNotice documentId={id} />
      {!editable && <Banner>You have view-only access to this document.</Banner>}
      {lostAccess && <Banner>Your access to this document changed. Reload to continue.</Banner>}
      {state.status === "expired" && (
        <Banner>Your session expired. Copy any unsaved text, then reload to log in again.</Banner>
      )}
      <DocumentEditor
        key={body.revision}
        content={body.content}
        editable={canType}
        showToolbar={canType}
        onChange={(content) => {
          html.current = content;
          queue.edit({ content });
        }}
      />
      {state.status === "conflict" && (
        <ConflictDialog onLoadLatest={() => queue.loadLatest()} onKeepMine={() => void queue.keepMine()} />
      )}
    </>
  );
}

function Banner({ children }: { children: string }) {
  return (
    <p role="status" className="border-b border-line bg-accent-soft px-4 py-2 text-center text-sm print:hidden">
      {children}
    </p>
  );
}
