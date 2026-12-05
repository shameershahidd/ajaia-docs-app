"use client";

import Link from "next/link";
import { useState } from "react";
import type { Role } from "@/lib/access";
import { DeleteDialog } from "./delete-dialog";
import { RenameForm } from "./rename-form";
import { RowMenu } from "./row-menu";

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
  const isOwner = role === "owner";

  return (
    <li className="relative flex items-center gap-3 px-4 py-3 first:rounded-t-lg last:rounded-b-lg hover:bg-app">
      <div className="min-w-0 flex-1">
        {mode === "rename" ? (
          <RenameForm
            id={id}
            title={title}
            version={version}
            onDone={(message) => {
              setError(message);
              setMode("view");
            }}
          />
        ) : (
          // The ::after overlay makes the whole row clickable.
          <Link href={`/documents/${id}`} className="block truncate font-medium after:absolute after:inset-0">
            {title}
          </Link>
        )}
        <p className="text-sm text-muted">
          Edited {edited} · {isOwner ? "Owned by you" : ownerName}
          {isOwner && shareCount > 0 && ` · Shared with ${shareCount}`}
        </p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      {!isOwner && <span className="badge shrink-0">{role === "editor" ? "Can edit" : "Can view"}</span>}
      {isOwner && (
        <RowMenu
          label={`Actions for ${title}`}
          onRename={() => {
            setError(null);
            setMode("rename");
          }}
          onDelete={() => setMode("delete")}
        />
      )}
      {mode === "delete" && <DeleteDialog id={id} title={title} onClose={() => setMode("view")} />}
    </li>
  );
}
