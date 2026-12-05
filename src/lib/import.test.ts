import { readFileSync } from "node:fs";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { PayloadTooLargeError, ValidationError } from "./errors";
import { convertMarkdown, convertText, importFile, titleFromFilename } from "./import";
import { MAX_IMPORT_BYTES, validateUpload } from "./import-rules";

const fixture = (name: string) => new Uint8Array(readFileSync(`tests/fixtures/${name}`));
const bytes = (text: string) => new TextEncoder().encode(text);

const EXPANDS = "This file expands to more than 20 MB and cannot be imported";

async function zip(files: Record<string, string | Uint8Array>) {
  const archive = new JSZip();
  for (const [name, data] of Object.entries(files)) archive.file(name, data);
  return archive.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

/** Rewrites the uncompressed size recorded in the central directory. */
function declareSize(archive: Uint8Array, size: number) {
  const copy = Buffer.from(archive);
  copy.writeUInt32LE(size, copy.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02])) + 24);
  return new Uint8Array(copy);
}

describe("converters", () => {
  it("converts the text fixture", async () => {
    expect(await importFile("sample.txt", fixture("sample.txt"))).toEqual({
      html:
        "<p>Meeting notes<br />Second line of the first paragraph.</p>" +
        "<p>Costs &lt;under&gt; $5 &amp; rising.</p><p>    Indented    with  spaces.</p>",
      warnings: [],
    });
  });

  it("handles CRLF and a byte order mark", async () => {
    expect((await importFile("a.TXT", bytes("﻿a\r\nb\r\n\r\nc"))).html).toBe("<p>a<br />b</p><p>c</p>");
  });

  it("converts the markdown fixture", async () => {
    const { html, warnings } = await importFile("sample.md", fixture("sample.md"));
    for (const part of [
      "<h1>Project Plan</h1>",
      "<strong>bold</strong>",
      "<em>italic</em>",
      '<a href="https://example.com" rel="noopener noreferrer" target="_blank">link</a>',
      "<h2>Goals</h2>",
      "<ul><li>Ship the editor</li><li>Add import</li></ul>",
      "<h3>Steps</h3><ol><li>Draft</li><li>Review</li></ol>",
      "<h3>Fine print</h3>",
      "<p>Name | Role</p><p>Alice | Owner</p><p>Bob | <strong>Editor</strong></p>",
    ]) {
      expect(html).toContain(part);
    }
    expect(warnings).toEqual([
      "1 table was converted to plain text",
      "1 heading below level 3 was changed to Heading 3",
    ]);
  });

  it("converts the docx fixture", async () => {
    const { html, warnings } = await importFile("sample.docx", fixture("sample.docx"));
    expect(html).toBe(
      "<h1>Sample Report</h1><h1>Overview</h1>" +
        "<p>This has <strong>bold</strong>, <em>italic</em> and <u>underlined</u> text.</p>" +
        "<h2>Details</h2><ul><li>First item</li><li>Second item</li></ul>",
    );
    expect(warnings).toEqual(["1 image was removed (images are not supported)"]);
  });

  it("keeps strikethrough and task state, and warns about what it drops", () => {
    const { html, warnings } = convertMarkdown(
      "~~old~~\n\n- [x] done\n- [ ] todo\n\n![a](a.png) ![b](b.png)\n\n[rel](/x) and [`code`](https://x.dev) and `plain`",
    );
    expect(html).toContain("<s>old</s>");
    expect(html).toContain("[x] done");
    expect(html).toContain("[ ] todo");
    expect(html).toContain('target="_blank">code</a> and <code>plain</code>');
    expect(html).toContain("<p>rel and ");
    expect(warnings).toEqual([
      "2 images were removed (images are not supported)",
      "1 link was removed and its text kept (only web and email links are supported)",
      "1 inline code style was removed to keep other formatting",
    ]);
  });

  it("strips scripts and javascript: links", () => {
    const { html } = convertMarkdown(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1)) <a href="JaVaScRiPt:alert(1)" onclick="y()">z</a>',
    );
    expect(html).not.toMatch(/script|alert|onclick|href/i);
    expect(convertText("<script>x</script>").html).toBe("<p>&lt;script&gt;x&lt;/script&gt;</p>");
  });

  it("derives a title from the filename", () => {
    expect(titleFromFilename("Q3 plan.v2.docx")).toBe("Q3 plan.v2");
    expect(titleFromFilename(".md")).toBe("Untitled document");
    expect(titleFromFilename(`${"a".repeat(201)}.txt`)).toBe("Untitled document");
  });
});

describe("validation", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

  it.each([
    ["big.txt", new Uint8Array(MAX_IMPORT_BYTES + 1).fill(97), PayloadTooLargeError, "2 MB"],
    ["empty.md", new Uint8Array(), ValidationError, "empty"],
    ["a.pdf", bytes("x"), ValidationError, ".txt, .md, or .docx"],
    ["renamed.docx", png, ValidationError, "not a valid .docx"],
    ["renamed.txt", png, ValidationError, "not UTF-8"],
    ["nul.md", bytes("a\0b"), ValidationError, "not UTF-8"],
  ])("rejects %s", (name, data, type, message) => {
    expect(() => validateUpload(name, data)).toThrow(type);
    expect(() => validateUpload(name, data)).toThrow(message);
  });

  it("rejects a zip that is not a Word document", async () => {
    await expect(importFile("a.docx", await zip({ "a.txt": "hi" }))).rejects.toThrow("not a valid .docx");
    await expect(importFile("a.docx", bytes("PK nonsense"))).rejects.toThrow("not a valid .docx");
  });

  it("rejects a small zip that declares a large uncompressed size", async () => {
    const bomb = declareSize(await zip({ "document.xml": "tiny" }), 21 * 1024 * 1024);
    expect(bomb.length).toBeLessThan(1000);
    await expect(importFile("a.docx", bomb)).rejects.toThrow(EXPANDS);
  });

  it("rejects a zip that understates its size", async () => {
    const archive = await zip({ "document.xml": new Uint8Array(21 * 1024 * 1024) });
    await expect(importFile("a.docx", declareSize(archive, 10))).rejects.toThrow(EXPANDS);
  });

  it("rejects more than 1,000 entries", async () => {
    const files = Object.fromEntries(Array.from({ length: 1001 }, (_, i) => [`f${i}`, "x"]));
    await expect(importFile("a.docx", await zip(files))).rejects.toThrow(EXPANDS);
  });
});
