import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "./logout-button";

export const metadata: Metadata = { title: "Documents | Ajaia Docs" };

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  // The proxy let the request through, so any cookie here is stale.
  if (!user) redirect("/api/auth/logout");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-4 py-12">
      <h1 className="text-2xl font-semibold">Documents</h1>
      <p>Signed in as {user.name}</p>
      <LogoutButton />
    </main>
  );
}
