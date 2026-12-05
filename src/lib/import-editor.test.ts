// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { normalizeSourceWhitespace, parseOptions } from "./editor-content";
import { editorExtensions } from "./editor-extensions";
import { convertMarkdown, convertText } from "./import";

function parse(html: string) {
  const editor = new Editor({ extensions: editorExtensions, content: normalizeSourceWhitespace(html), parseOptions });
  const result = { html: editor.getHTML(), text: editor.state.doc.textContent };
  editor.destroy();
  return result;
}

/**
 * Each element with its text, sorted because the editor may reorder nested marks.
 * Ignores the paragraphs the editor adds inside list items.
 */
function outline(html: string) {
  const root = new DOMParser().parseFromString(html, "text/html").body;
  root.querySelectorAll("li > p").forEach((p) => p.replaceWith(...p.childNodes));
  return [...root.querySelectorAll("*")].map((el) => `${el.tagName}:${el.textContent}`).sort();
}

describe("imported HTML in the editor", () => {
  it.each([
    "# a\n\n## b\n\n### c\n\n#### d\n\n**e** *f* ~~g~~ `h` [i](https://x.dev)  \nj\nk",
    "- one\n- two\n  - nested **bold**\n\n3. three\n4. four\n\n> quote\n\n```js\nif (x) {\n\ty();\n}\n```\n\n---",
    "***all*** **[bold link](https://x.dev)**\n\n| a | b |\n|---|---|\n| *c* | d |",
  ])("keeps headings, lists and marks: %s", (markdown) => {
    const { html } = convertMarkdown(markdown);
    expect(outline(parse(html).html)).toEqual(outline(html));
  });

  it("keeps text spacing from a .txt file", () => {
    const { html } = convertText("  a    b\n\tc\n\nd");
    expect(parse(html).html).toBe(html.replaceAll("<br />", "<br>"));
  });
});
