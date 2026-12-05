import { z } from "zod";
import { listAccessibleDocuments, type Role } from "@/lib/access";
import { PayloadTooLargeError } from "@/lib/errors";
import { titleSchema } from "@/lib/title";

export const MAX_CONTENT_BYTES = 1024 * 1024;
const MAX_INT = 2_147_483_647;

export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: z.string().optional(),
    baseVersion: z.number().int().positive().max(MAX_INT),
  })
  .refine((body) => body.title !== undefined || body.content !== undefined, "Provide a title or content");

export function assertContentSize(content: string) {
  if (Buffer.byteLength(content, "utf8") > MAX_CONTENT_BYTES) {
    throw new PayloadTooLargeError("Document content is larger than 1 MB");
  }
}

export type DocumentListItem = {
  id: string;
  title: string;
  version: number;
  updatedAt: Date;
  owner: { name: string; email: string };
  role: Role;
  shareCount?: number;
};

export async function getDocumentLists(userId: string) {
  const owned: DocumentListItem[] = [];
  const shared: DocumentListItem[] = [];
  for (const { shareCount, ...item } of await listAccessibleDocuments(userId)) {
    if (item.role === "owner") owned.push({ ...item, shareCount });
    else shared.push(item);
  }
  return { owned, shared };
}
