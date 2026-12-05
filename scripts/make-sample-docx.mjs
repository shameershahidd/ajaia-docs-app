// Regenerates tests/fixtures/sample.docx: node scripts/make-sample-docx.mjs
import { writeFileSync } from "node:fs";
import { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } from "docx";

// A 1x1 PNG.
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);

const bullet = (text) => new Paragraph({ text, bullet: { level: 0 } });

const doc = new Document({
  sections: [
    {
      children: [
        new Paragraph({ text: "Sample Report", heading: HeadingLevel.TITLE }),
        new Paragraph({ text: "Overview", heading: HeadingLevel.HEADING_1 }),
        new Paragraph({
          children: [
            new TextRun("This has "),
            new TextRun({ text: "bold", bold: true }),
            new TextRun(", "),
            new TextRun({ text: "italic", italics: true }),
            new TextRun(" and "),
            new TextRun({ text: "underlined", underline: {} }),
            new TextRun(" text."),
          ],
        }),
        new Paragraph({ text: "Details", heading: HeadingLevel.HEADING_2 }),
        bullet("First item"),
        bullet("Second item"),
        new Paragraph({
          children: [new ImageRun({ type: "png", data: png, transformation: { width: 40, height: 40 } })],
        }),
      ],
    },
  ],
});

writeFileSync(new URL("../tests/fixtures/sample.docx", import.meta.url), await Packer.toBuffer(doc));
