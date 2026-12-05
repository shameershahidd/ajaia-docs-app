import { NextResponse } from "next/server";
import { readJson, route } from "@/lib/api";
import { removeShare, requireOwnedDocument, updateShare, updateShareSchema } from "@/lib/shares";

type Context = RouteContext<"/api/documents/[id]/shares/[userId]">;

export const PATCH = route(async (request: Request, context: Context) => {
  const { id, userId } = await context.params;
  const { doc } = await requireOwnedDocument(id);
  const { role } = updateShareSchema.parse(await readJson(request));
  await updateShare(doc.id, userId, role);
  return NextResponse.json({ userId, role });
});

export const DELETE = route(async (_request: Request, context: Context) => {
  const { id, userId } = await context.params;
  const { doc } = await requireOwnedDocument(id);
  await removeShare(doc.id, userId);
  return NextResponse.json({ ok: true });
});
