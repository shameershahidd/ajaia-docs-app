"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DocumentIcon } from "@/components/document-icon";
import { Menu } from "@/components/menu";
import type { Role } from "@/lib/access";
import { DeleteDialog } from "./delete-dialog";
import { RenameForm } from "./rename-form";

type Props = {
  id: string;
  title: string;
  version: number;
  role: Role;
  ownerName: string;
  edited: string;
  shareCount: number;
};

export function DocumentRow({ id, title, version, role, ownerName, edited, shareCount }: Props) {
  const [mode, setMode] = useState<"view" | "rename" | "delete">("view");
  const [error, setError] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const isOwner = role === "owner";

  function backToView() {
    setMode("view");
    menuButton.current?.focus();
  }

  return (
    <li className="relative flex items-center gap-3 px-4 py-3 first:rounded-t-lg last:rounded-b-lg hover:bg-accent-soft/50">
      <DocumentIcon />
      <div className="min-w-0 flex-1">
        {mode === "rename" ? (
          <RenameForm
            id={id}
            title={title}
            version={version}
            onDone={(message) => {
              setError(message);
              backToView();
            }}
          />
        ) : (
          // The ::after overlay makes the whole row clickable.
          <Link href={`/documents/${id}`} className="block truncate font-medium after:absolute after:inset-0">
            {title}
          </Link>
        )}
        <p className="text-sm text-muted">
          Edited {edited} · {isOwner ? "Owned by you" : `Owned by ${ownerName}`}
          {isOwner && shareCount > 0 && ` · Shared with ${shareCount}`}
        </p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      {/* One fixed column, so badges and menu buttons line up across rows. */}
      <div className="flex w-20 shrink-0 justify-end">
        {isOwner ? (
          <Menu
            label={`Actions for ${title}`}
            trigger="⋮"
            triggerClass="btn px-2"
            triggerRef={menuButton}
            items={[
              {
                label: "Rename",
                onSelect: () => {
                  setError(null);
                  setMode("rename");
                },
              },
              { label: "Delete", danger: true, onSelect: () => setMode("delete") },
            ]}
          />
        ) : (
          <span className="badge whitespace-nowrap">{role === "editor" ? "Can edit" : "Can view"}</span>
        )}
      </div>
      {mode === "delete" && <DeleteDialog id={id} title={title} onClose={backToView} />}
    </li>
  );
}
