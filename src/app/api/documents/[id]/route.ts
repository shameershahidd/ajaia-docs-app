import { NextResponse } from "next/server";
import { canEdit, canManage, getDocumentWithRole } from "@/lib/access";
import { readJson, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertContentSize, updateDocumentSchema } from "@/lib/documents";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { sanitizeContent } from "@/lib/sanitize";

type Context = RouteContext<"/api/documents/[id]">;

async function loadForUser(context: Context) {
  const user = await requireUser();
  const { id } = await context.params;
  const access = await getDocumentWithRole(id, user.id);
  if (!access) throw new NotFoundError("Document not found");
  return { ...access, userId: user.id };
}

export const GET = route(async (_request: Request, context: Context) => {
  const { doc, role } = await loadForUser(context);
  return NextResponse.json({ ...doc, role });
});

export const PATCH = route(async (request: Request, context: Context) => {
  const { doc, role, userId } = await loadForUser(context);
  if (!canEdit(role)) throw new ForbiddenError();

  const { title, content, baseVersion } = updateDocumentSchema.parse(await readJson(request));
  let clean: string | undefined;
  if (content !== undefined) {
    assertContentSize(content);
    clean = sanitizeContent(content);
    // Sanitizing can grow content (link attributes), which must stay saveable.
    assertContentSize(clean);
  }

  // The version in the where clause makes check-and-write a single atomic step.
  const [updated] = await db.document.updateManyAndReturn({
    where: { id: doc.id, version: baseVersion },
    data: { title, content: clean, version: { increment: 1 } },
    select: { version: true, updatedAt: true, title: true },
  });
  if (updated) return NextResponse.json(updated);

  const latest = await getDocumentWithRole(doc.id, userId);
  if (!latest) throw new NotFoundError("Document not found");
  throw new ConflictError("This document was changed elsewhere", {
    current: { ...latest.doc, role: latest.role },
  });
});

export const DELETE = route(async (_request: Request, context: Context) => {
  const { doc, role } = await loadForUser(context);
  if (!canManage(role)) throw new ForbiddenError("Only the owner can delete this document");
  // deleteMany so a concurrent delete is not an error.
  await db.document.deleteMany({ where: { id: doc.id } });
  return NextResponse.json({ ok: true });
});
