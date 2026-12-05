import { db } from "@/lib/db";
import type { ShareRole } from "@/generated/prisma/enums";

export type Role = "owner" | "editor" | "viewer";

type Access = { ownerId: string; shares: { userId: string; role: ShareRole }[] };

export function resolveRole({ ownerId, shares }: Access, userId: string): Role | null {
  if (ownerId === userId) return "owner";
  const share = shares.find((s) => s.userId === userId);
  if (!share) return null;
  return share.role === "EDITOR" ? "editor" : "viewer";
}

export const canView = (role: Role | null) => role !== null;
export const canEdit = (role: Role | null) => role === "owner" || role === "editor";
export const canManage = (role: Role | null) => role === "owner";

const ownerSelect = { select: { name: true, email: true } } as const;

/** Returns null both when the document is missing and when the user has no access. */
export async function getDocumentWithRole(docId: string, userId: string) {
  // Postgres rejects NUL, and no id contains it.
  if (docId.includes("\0")) return null;
  const found = await db.document.findUnique({
    where: { id: docId },
    include: { owner: ownerSelect, shares: { where: { userId }, select: { userId: true, role: true } } },
  });
  if (!found) return null;
  const role = resolveRole(found, userId);
  if (!role) return null;
  const { title, content, version, importedFrom, createdAt, updatedAt, owner } = found;
  const doc = { id: found.id, title, content, version, importedFrom, createdAt, updatedAt, owner };
  return { doc, role };
}

/** Every document the user owns or has been given, newest first, without content. */
export async function listAccessibleDocuments(userId: string) {
  const found = await db.document.findMany({
    where: { OR: [{ ownerId: userId }, { shares: { some: { userId } } }] },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      version: true,
      updatedAt: true,
      ownerId: true,
      owner: ownerSelect,
      shares: { where: { userId }, select: { userId: true, role: true } },
      _count: { select: { shares: true } },
    },
  });
  return found.flatMap(({ ownerId, shares, _count, ...doc }) => {
    const role = resolveRole({ ownerId, shares }, userId);
    return role ? [{ ...doc, role, shareCount: _count.shares }] : [];
  });
}
