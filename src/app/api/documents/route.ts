import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getDocumentLists } from "@/lib/documents";

export const GET = route(async () => {
  const user = await requireUser();
  return NextResponse.json(await getDocumentLists(user.id));
});

// No existing document is involved, so there is no access to check beyond sign-in.
export const POST = route(async () => {
  const user = await requireUser();
  const doc = await db.document.create({ data: { ownerId: user.id }, select: { id: true } });
  return NextResponse.json(doc, { status: 201 });
});
