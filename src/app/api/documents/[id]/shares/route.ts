import { NextResponse } from "next/server";
import { readJson, route } from "@/lib/api";
import { addShare, addShareSchema, listShares, requireOwnedDocument } from "@/lib/shares";

type Context = RouteContext<"/api/documents/[id]/shares">;

export const GET = route(async (_request: Request, context: Context) => {
  const { doc } = await requireOwnedDocument((await context.params).id);
  return NextResponse.json({ owner: doc.owner, shares: await listShares(doc.id) });
});

export const POST = route(async (request: Request, context: Context) => {
  const { doc, userId } = await requireOwnedDocument((await context.params).id);
  const { email, role } = addShareSchema.parse(await readJson(request));
  const { created, share } = await addShare(doc.id, userId, email, role);
  return NextResponse.json(share, { status: created ? 201 : 200 });
});
