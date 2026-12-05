import { describe, expect, it } from "vitest";
import { convertMarkdown } from "./import";
import { markdownFilename, toMarkdown } from "./markdown-export";

const html =
  "<h1>Title</h1><h2>Sub</h2><p><strong>b</strong> <em>i</em> <u>u</u> <s>s</s> <code>c</code> " +
  '<a target="_blank" rel="noopener noreferrer" href="https://example.com">link</a></p>' +
  "<ul><li><p>one</p><ul><li><p>nested</p></li></ul></li><li><p>two</p></li></ul>" +
  '<ol start="3"><li><p>three</p></li><li><p>four</p></li></ol>' +
  "<blockquote><p>quote</p></blockquote><pre><code>x = 1</code></pre><hr><p>end<br>line</p>";

describe("Markdown export", () => {
  it("converts everything the editor supports", () => {
    expect(toMarkdown(html)).toBe(
      [
        "# Title",
        "## Sub",
        "**b** *i* <u>u</u> ~~s~~ `c` [link](https://example.com)",
        "- one\n  - nested\n- two",
        "3. three\n4. four",
        "> quote",
        "```\nx = 1\n```",
        "---",
        "end  \nline",
      ].join("\n\n") + "\n",
    );
  });

  it("round-trips through the importer without warnings", () => {
    const result = convertMarkdown(toMarkdown(html));
    expect(result.warnings).toEqual([]);
    for (const tag of ["<h1>", "<h2>", "<strong>", "<em>", "<u>", "<s>", '<ol start="3">', "<blockquote>", "<pre>"]) {
      expect(result.html).toContain(tag);
    }
  });

  it("makes a safe filename", () => {
    expect(markdownFilename('a/b: "c"?')).toBe("a-b- -c--.md");
    expect(markdownFilename("  ")).toBe("Untitled document.md");
  });
});
