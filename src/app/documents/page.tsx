import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentLists, type DocumentListItem } from "@/lib/documents";
import { relativeTime } from "@/lib/relative-time";
import { DocumentRow } from "./document-row";
import { NewDocumentButton } from "./new-document-button";

export const metadata: Metadata = { title: "Documents | Ajaia Docs" };

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  // The proxy let the request through, so any cookie here is stale.
  if (!user) redirect("/api/auth/logout");

  const { owned, shared } = await getDocumentLists(user.id);

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
        <div className="flex flex-wrap items-start gap-2">
          <NewDocumentButton />
          {/* The wrapper carries the tooltip: disabled buttons do not get hover events everywhere. */}
          <span title="Coming soon">
            <button type="button" disabled className="btn">
              Import file
            </button>
          </span>
        </div>
        <Section
          title="My documents"
          empty="No documents yet. Select New document to create one."
          items={owned}
        />
        <Section title="Shared with me" empty="Nothing has been shared with you yet." items={shared} />
      </main>
    </>
  );
}

function Section({ title, empty, items }: { title: string; empty: string; items: DocumentListItem[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="card p-6 text-center text-sm text-muted">{empty}</p>
      ) : (
        <ul className="card divide-y divide-line">
          {items.map((item) => (
            <DocumentRow
              key={item.id}
              id={item.id}
              title={item.title}
              version={item.version}
              role={item.role}
              ownerName={item.owner.name}
              edited={relativeTime(item.updatedAt)}
              shareCount={item.shareCount ?? 0}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
