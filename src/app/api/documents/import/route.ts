import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertContentSize } from "@/lib/documents";
import { PayloadTooLargeError, ValidationError } from "@/lib/errors";
import { cleanFilename, importFile, titleFromFilename } from "@/lib/import";
import { MAX_IMPORT_BYTES } from "@/lib/import-rules";

// Room for the multipart boundaries and headers around the file.
const MAX_REQUEST_BYTES = MAX_IMPORT_BYTES + 64 * 1024;

// Creates a new document, so there is no existing one to check access to.
export const POST = route(async (request: Request) => {
  const user = await requireUser();
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    throw new PayloadTooLargeError("File is larger than 2 MB.");
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new ValidationError('Upload a file in the "file" field');
  // Checked before reading the file into a second buffer.
  if (file.size > MAX_IMPORT_BYTES) throw new PayloadTooLargeError("File is larger than 2 MB.");

  const { html, warnings } = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
  // A document over the content limit could never be saved again.
  assertContentSize(html);

  const doc = await db.document.create({
    data: {
      ownerId: user.id,
      title: titleFromFilename(file.name),
      content: html,
      importedFrom: cleanFilename(file.name),
    },
    select: { id: true },
  });
  return NextResponse.json({ id: doc.id, warnings }, { status: 201 });
});
