import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getDocumentWithRole, type Role } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Document | Ajaia Docs" };

const roleLabels: Record<Role, string> = { owner: "Owner", editor: "Can edit", viewer: "Can view" };

export default async function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout");

  const { id } = await params;
  const access = await getDocumentWithRole(id, user.id);
  if (!access) notFound();

  return (
    <>
      <AppHeader userName={user.name} />
      <main className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-4 py-8">
        <Link href="/documents" className="text-sm text-accent hover:underline">
          Back to documents
        </Link>
        <div className="card flex w-full flex-col items-start gap-3 p-8">
          <h1 className="text-2xl font-semibold break-words">{access.doc.title}</h1>
          <span className="badge">{roleLabels[access.role]}</span>
          <p className="text-sm text-muted">The editor is coming soon.</p>
        </div>
      </main>
    </>
  );
}
