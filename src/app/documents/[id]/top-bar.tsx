"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogoutButton } from "@/app/documents/logout-button";
import type { Role } from "@/lib/access";
import type { SaveState } from "@/lib/save-queue";
import { SaveIndicator } from "./save-indicator";
import { TitleField } from "./title-field";

type Props = {
  title: string;
  onTitle: (title: string) => void;
  role: Role;
  editable: boolean;
  save: SaveState | null;
  onRetry: () => void;
  userName: string;
  hasUnsaved: () => boolean;
  beforeLeave: () => Promise<boolean>;
};

export function TopBar(props: Props) {
  const router = useRouter();
  const { role, save } = props;

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-2">
      <Link
        href="/documents"
        className="text-sm text-accent hover:underline"
        onNavigate={(event) => {
          if (!props.hasUnsaved()) return;
          event.preventDefault();
          void props.beforeLeave().then((leave) => leave && router.push("/documents"));
        }}
      >
        Back to documents
      </Link>
      <div className="min-w-48 flex-1">
        <TitleField title={props.title} editable={props.editable} onCommit={props.onTitle} />
      </div>
      {save && <SaveIndicator state={save} onRetry={props.onRetry} />}
      {role === "owner" ? (
        <span title="Coming soon">
          <button type="button" disabled className="btn">
            Share
          </button>
        </span>
      ) : (
        <span className="badge">{role === "editor" ? "Can edit" : "Can view"}</span>
      )}
      <div className="flex items-center gap-2 border-l border-line pl-3">
        <span className="max-w-32 truncate text-sm text-muted">{props.userName}</span>
        <LogoutButton beforeLogout={props.beforeLeave} />
      </div>
    </header>
  );
}
