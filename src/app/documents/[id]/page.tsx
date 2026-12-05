import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { canEdit, getDocumentWithRole } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { Workspace } from "./workspace";

// Shared by the metadata and the page, so each request queries once.
const loadDocument = cache(getDocumentWithRole);

export async function generateMetadata({ params }: PageProps<"/documents/[id]">): Promise<Metadata> {
  const user = await getCurrentUser();
  // No title without access, so it cannot leak.
  const access = user && (await loadDocument((await params).id, user.id));
  return { title: access ? access.doc.title : "Not found" };
}

export default async function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout");

  const { id } = await params;
  const access = await loadDocument(id, user.id);
  if (!access) notFound();

  const { title, content, version, importedFrom } = access.doc;
  return (
    <Workspace
      key={id}
      id={id}
      initial={{ title, content, version }}
      role={access.role}
      editable={canEdit(access.role)}
      userName={user.name}
      importedFrom={importedFrom}
    />
  );
}
