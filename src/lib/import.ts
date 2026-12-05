// Pure file-to-editor-HTML conversion. No Next.js imports; nothing touches disk.
import mammoth from "mammoth";
import { Marked } from "marked";
import { normalizeSourceWhitespace } from "@/lib/editor-content";
import { ValidationError } from "@/lib/errors";
import { describeChanges, normalizeForEditor } from "@/lib/import-normalize";
import { invalidDocx, validateUpload } from "@/lib/import-rules";
import { assertNestingDepth, sanitizeContent } from "@/lib/sanitize";
import { titleSchema } from "@/lib/title";
import { assertSafeZip } from "@/lib/zip-limits";

export type Conversion = { html: string; warnings: string[] };

const marked = new Marked({ gfm: true, async: false });

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function finish(rawHtml: string): Conversion {
  assertNestingDepth(rawHtml);
  const { html, changes } = normalizeForEditor(rawHtml);
  return {
    html: normalizeSourceWhitespace(sanitizeContent(html)).trim(),
    warnings: describeChanges(changes),
  };
}

export function convertText(text: string): Conversion {
  const html = text
    .replace(/\r\n?/g, "\n")
    .replaceAll("\t", "    ")
    .split(/\n(?:[ ]*\n)+/)
    .map((block) => block.replace(/^\n+|\n+$/g, ""))
    .filter((block) => block.trim())
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br />")}</p>`)
    .join("");
  return { html: sanitizeContent(html), warnings: [] };
}

export function convertMarkdown(markdown: string) {
  let html: string;
  try {
    html = marked.parse(markdown) as string;
  } catch (error) {
    // marked recurses once per nesting level.
    if (error instanceof RangeError) throw new ValidationError("Content is nested too deeply");
    throw error;
  }
  return finish(html);
}

export async function convertDocx(bytes: Uint8Array) {
  await assertSafeZip(bytes);
  const result = await mammoth
    .convertToHtml(
      { buffer: Buffer.from(bytes) },
      {
        styleMap: [
          "p[style-name='Title'] => h1:fresh",
          "p[style-name='Heading 1'] => h1:fresh",
          "p[style-name='Heading 2'] => h2:fresh",
          "p[style-name='Heading 3'] => h3:fresh",
          "u => u",
        ],
        // Images are only counted, so skip reading their bytes.
        convertImage: mammoth.images.imgElement(async () => ({ src: "" })),
      },
    )
    .catch(() => {
      throw invalidDocx();
    });
  return finish(result.value);
}

export async function importFile(name: string, bytes: Uint8Array): Promise<Conversion> {
  const { extension, text } = validateUpload(name, bytes);
  if (extension === ".docx") return convertDocx(bytes);
  return extension === ".md" ? convertMarkdown(text) : convertText(text);
}

/** The filename without path or control characters, safe to store and show. */
export function cleanFilename(name: string) {
  const base = name.split(/[/\\]/).pop() ?? "";
  return base.replace(/\p{Cc}/gu, "").slice(-255);
}

export function titleFromFilename(name: string) {
  const parsed = titleSchema.safeParse(cleanFilename(name).replace(/\.[^.]*$/, ""));
  return parsed.success ? parsed.data : "Untitled document";
}
