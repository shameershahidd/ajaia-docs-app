import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canEdit, getDocumentWithRole } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { Workspace } from "./workspace";

export const metadata: Metadata = { title: "Document | Ajaia Docs" };

export default async function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout");

  const { id } = await params;
  const access = await getDocumentWithRole(id, user.id);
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
