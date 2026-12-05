import TurndownService from "turndown";

/** Editor HTML to Markdown, using only what the editor schema can contain. */
export function toMarkdown(html: string) {
  const turndown = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
    hr: "---",
  });

  turndown.addRule("strike", {
    filter: ["s"],
    replacement: (content) => `~~${content}~~`,
  });
  // Markdown has no underline; inline HTML survives most renderers and re-import.
  turndown.addRule("underline", {
    filter: ["u"],
    replacement: (content) => `<u>${content}</u>`,
  });
  turndown.addRule("listItem", {
    filter: "li",
    replacement: (content, node) => {
      const parent = node.parentNode as Element;
      const items = Array.from(parent.children);
      const start = Number(parent.getAttribute("start") ?? 1);
      const marker = parent.nodeName === "OL" ? `${start + items.indexOf(node as Element)}. ` : "- ";
      const body = content.trim().replace(/\n/g, `\n${" ".repeat(marker.length)}`);
      return `${marker}${body}${node.nextSibling ? "\n" : ""}`;
    },
  });

  // The editor wraps list text in <p>, which would space every list out.
  const tight = html.replace(/<li><p>((?:(?!<\/p>)[\s\S])*)<\/p>(?=<\/li>|<ul|<ol)/g, "<li>$1");
  return `${turndown.turndown(tight)}\n`;
}

export function markdownFilename(title: string) {
  const safe = title.replace(/[\\/:*?"<>|\p{Cc}]/gu, "-").trim();
  return `${safe || "Untitled document"}.md`;
}
