// Share queries. Callers must have checked access with requireOwnedDocument first.
import { z } from "zod";
import { canManage, getDocumentWithRole } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { emailSchema } from "@/lib/email";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import type { ShareRole } from "@/generated/prisma/enums";

const roleSchema = z.enum(["VIEWER", "EDITOR"]);
export const addShareSchema = z.object({ email: emailSchema, role: roleSchema });
export const updateShareSchema = z.object({ role: roleSchema });

const userSelect = { select: { name: true, email: true } } as const;

/** 404 for users who cannot see the document, 403 for those who can but do not own it. */
export async function requireOwnedDocument(documentId: string) {
  const user = await requireUser();
  const access = await getDocumentWithRole(documentId, user.id);
  if (!access) throw new NotFoundError("Document not found");
  if (!canManage(access.role)) throw new ForbiddenError("Only the owner can manage sharing");
  return { doc: access.doc, userId: user.id };
}

export async function listShares(documentId: string) {
  const shares = await db.documentShare.findMany({
    where: { documentId },
    orderBy: { createdAt: "asc" },
    select: { userId: true, role: true, user: userSelect },
  });
  return shares.map(({ userId, role, user }) => ({ userId, ...user, role }));
}

/** Creates the share, or updates the role if the user already has one. */
export async function addShare(documentId: string, ownerId: string, email: string, role: ShareRole) {
  const target = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  });
  if (!target) throw new ValidationError("No user found with that email");
  if (target.id === ownerId) throw new ValidationError("You already own this document");

  // skipDuplicates makes "was it new?" safe against concurrent requests.
  const { count } = await db.documentShare.createMany({
    data: { documentId, userId: target.id, role },
    skipDuplicates: true,
  });
  if (count === 0) await updateShare(documentId, target.id, role);
  return { created: count === 1, share: { userId: target.id, name: target.name, email: target.email, role } };
}

/** Postgres rejects NUL, and no id contains it. */
function assertUserId(userId: string) {
  if (userId.includes("\0")) throw new NotFoundError("Share not found");
}

export async function updateShare(documentId: string, userId: string, role: ShareRole) {
  assertUserId(userId);
  const { count } = await db.documentShare.updateMany({ where: { documentId, userId }, data: { role } });
  if (count === 0) throw new NotFoundError("Share not found");
}

export async function removeShare(documentId: string, userId: string) {
  assertUserId(userId);
  const { count } = await db.documentShare.deleteMany({ where: { documentId, userId } });
  if (count === 0) throw new NotFoundError("Share not found");
}
