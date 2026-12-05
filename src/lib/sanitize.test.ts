import { describe, expect, it } from "vitest";
import { sanitizeContent } from "./sanitize";

describe("sanitizeContent", () => {
  it("keeps supported formatting", () => {
    const html =
      "<h1>a</h1><h2>b</h2><h3>c</h3><p><strong>d</strong><b>e</b><em>f</em><i>g</i><u>h</u><s>i</s><br /></p>" +
      "<ul><li>j</li></ul><blockquote>k</blockquote><pre><code>l</code></pre><hr />";
    expect(sanitizeContent(html)).toBe(html);
  });

  it("removes scripts, unknown tags, handlers and styles", () => {
    expect(
      sanitizeContent('<script>alert(1)</script><div><p onclick="x()" style="color:red" class="c">hi</p></div><img src=x onerror=alert(1)>'),
    ).toBe("<p>hi</p>");
  });

  it("forces rel and target on allowed links", () => {
    expect(sanitizeContent('<a href="https://example.com" rel="opener" target="_self">x</a>')).toBe(
      '<a href="https://example.com" rel="noopener noreferrer" target="_blank">x</a>',
    );
    expect(sanitizeContent('<a href="mailto:a@b.co">x</a>')).toContain('href="mailto:a@b.co"');
  });

  it.each([
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "java&#x09;script:alert(1)",
    "data:text/html,x",
    "//evil.example",
    "/relative",
  ])("drops the href %s", (href) => {
    expect(sanitizeContent(`<a href="${href}">x</a>`)).toBe("<a>x</a>");
  });

  it("keeps only an integer start on ordered lists", () => {
    expect(sanitizeContent('<ol start="4"><li>a</li></ol>')).toBe('<ol start="4"><li>a</li></ol>');
    for (const bad of ["x", "1.5", "", "4; alert(1)"]) {
      expect(sanitizeContent(`<ol start="${bad}"><li>a</li></ol>`)).toBe("<ol><li>a</li></ol>");
    }
    expect(sanitizeContent('<ul start="4"><li>a</li></ul>')).toBe("<ul><li>a</li></ul>");
  });
});
