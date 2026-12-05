"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogoutButton } from "@/app/documents/logout-button";
import { DocumentIcon } from "@/components/document-icon";
import type { Role } from "@/lib/access";
import type { SaveState } from "@/lib/save-queue";
import { DownloadMenu } from "./download-menu";
import { SaveIndicator } from "./save-indicator";
import { ShareButton } from "./share-button";
import { TitleField } from "./title-field";

type Props = {
  documentId: string;
  title: string;
  onTitle: (title: string) => void;
  role: Role;
  editable: boolean;
  save: SaveState | null;
  onRetry: () => void;
  userName: string;
  hasUnsaved: () => boolean;
  beforeLeave: () => Promise<boolean>;
  getHtml: () => string;
};

export function TopBar(props: Props) {
  const router = useRouter();
  const { role, save } = props;

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-surface px-4 py-2 print:hidden">
      <div className="flex w-full min-w-0 items-center gap-2 md:w-auto md:flex-1">
        <Link
          href="/documents"
          title="Back to documents"
          className="btn shrink-0 border-transparent px-2"
          onNavigate={(event) => {
            if (!props.hasUnsaved()) return;
            event.preventDefault();
            void props.beforeLeave().then((leave) => leave && router.push("/documents"));
          }}
        >
          <span aria-hidden>←</span>
          <span className="sr-only">Back to documents</span>
        </Link>
        <DocumentIcon />
        <div className="min-w-0 flex-1">
          <TitleField title={props.title} editable={props.editable} onCommit={props.onTitle} />
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center justify-end gap-3 md:w-auto">
        {/* mr-auto pushes the actions to the right when this wraps to its own row. */}
        <div className="mr-auto">{save && <SaveIndicator state={save} onRetry={props.onRetry} />}</div>
        <DownloadMenu title={props.title} getHtml={props.getHtml} />
        {role === "owner" ? (
          <ShareButton documentId={props.documentId} title={props.title} />
        ) : (
          <span className="badge whitespace-nowrap">{role === "editor" ? "Can edit" : "Can view"}</span>
        )}
        <div className="flex items-center gap-2 border-l border-line pl-3">
          <span className="max-w-24 truncate text-sm text-muted sm:max-w-32">{props.userName}</span>
          <LogoutButton beforeLogout={props.beforeLeave} />
        </div>
      </div>
    </header>
  );
}
