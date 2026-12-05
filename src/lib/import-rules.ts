// Upload rules shared by the browser and the API. Keep free of server imports.
import { PayloadTooLargeError, ValidationError } from "@/lib/errors";

export const IMPORT_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const SUPPORTED_TEXT = "Supports .txt, .md, and .docx up to 2 MB";

export type ImportExtension = (typeof IMPORT_EXTENSIONS)[number];

export const warningsKey = (documentId: string) => `import-warnings:${documentId}`;

/** Checks name, size and content. Returns the extension, and the text for text files. */
export function validateUpload(name: string, bytes: Uint8Array) {
  const extension = IMPORT_EXTENSIONS.find((e) => name.toLowerCase().endsWith(e));
  if (!extension) throw new ValidationError("Unsupported file type. Choose a .txt, .md, or .docx file.");
  if (bytes.length > MAX_IMPORT_BYTES) throw new PayloadTooLargeError("File is larger than 2 MB.");
  if (bytes.length === 0) throw new ValidationError("File is empty.");

  if (extension === ".docx") {
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw invalidDocx();
    return { extension, text: "" };
  }

  let text: string | null = null;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {}
  // NUL is valid UTF-8 but only shows up in binary files (and Postgres rejects it).
  if (text === null || text.includes("\0")) {
    throw new ValidationError(
      `This ${extension} file is not UTF-8 text. Supported types are .txt, .md, and .docx.`,
    );
  }
  return { extension, text };
}

export function invalidDocx() {
  return new ValidationError("This is not a valid .docx file. Supported types are .txt, .md, and .docx.");
}
