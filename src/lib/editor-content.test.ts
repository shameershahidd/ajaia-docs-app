// @vitest-environment jsdom
import { Editor, getSchema } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { normalizeSourceWhitespace, parseOptions } from "./editor-content";
import { editorExtensions } from "./editor-extensions";
import { sanitizeContent } from "./sanitize";

function roundTrip(html: string) {
  const editor = new Editor({
    extensions: editorExtensions,
    content: normalizeSourceWhitespace(html),
    parseOptions,
  });
  const output = editor.getHTML();
  editor.destroy();
  return output;
}

const compact =
  "<h1>Notes</h1><p>One <strong>two</strong> <em>three</em></p>" +
  '<ul><li><p>a</p></li></ul><ol start="3"><li><p>b</p></li></ol><blockquote><p>c</p></blockquote>';

const pretty = `
<h1>
  Notes
</h1>
<p>
  One <strong>two</strong>
  <em>three</em>
</p>
<ul>
\t<li>
    <p>a</p>
  </li>
</ul>
<ol start="3">\r\n  <li><p>b</p></li>\r\n</ol>
<blockquote>
    <p>c</p>
</blockquote>
`;

describe("editor content", () => {
  it("adds no stray spaces or empty nodes for pretty-printed HTML", () => {
    expect(roundTrip(pretty)).toBe(compact);
  });

  it("leaves compact HTML unchanged", () => {
    expect(normalizeSourceWhitespace(compact)).toBe(compact);
    expect(roundTrip(compact)).toBe(compact);
  });

  it("keeps repeated, leading and trailing spaces the user typed", () => {
    const typed = "<p>  a    b <strong>  c  </strong>  </p>";
    expect(roundTrip(typed)).toBe(typed);
  });

  it("keeps whitespace inside code blocks", () => {
    const code = "<pre><code>if (x) {\n\n    y();\n\t}</code></pre>";
    expect(roundTrip(code)).toBe(code);
  });

  it("produces output the sanitizer does not change", () => {
    const html =
      '<h2>a</h2><h3>b</h3><p><s>c</s> <u>d</u> <code>e</code><br><a target="_blank" rel="noopener noreferrer" href="https://example.com">f</a></p>' +
      "<pre><code>g</code></pre><hr>";
    const output = roundTrip(html);
    expect(sanitizeContent(output)).toBe(sanitizeContent(html));
    expect(output).not.toMatch(/class=|title=|type=/);
  });

  it("drops what the allowlist does not support", () => {
    expect(
      roundTrip('<h4>a</h4><p><a href="ftp://x.example">b</a> <a href="/c">c</a></p><pre><code class="language-js">d</code></pre><ol type="a"><li><p>e</p></li></ol>'),
    ).toBe("<p>a</p><p>b c</p><pre><code>d</code></pre><ol><li><p>e</p></li></ol>");
  });

  it("registers exactly the supported nodes and marks", () => {
    const schema = getSchema(editorExtensions);
    expect(Object.keys(schema.nodes).sort()).toEqual(
      ["blockquote", "bulletList", "codeBlock", "doc", "hardBreak", "heading", "horizontalRule", "listItem", "orderedList", "paragraph", "text"],
    );
    expect(Object.keys(schema.marks).sort()).toEqual(["bold", "code", "italic", "link", "strike", "underline"]);
  });
});
