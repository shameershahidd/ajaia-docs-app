import { Parser } from "htmlparser2";
import sanitizeHtml from "sanitize-html";
import { ValidationError } from "@/lib/errors";

const MAX_DEPTH = 200;

/** Parsing cost grows with the square of nesting depth, so stop early on absurd input. */
export function assertNestingDepth(html: string) {
  let depth = 0;
  const parser = new Parser({
    onopentag: () => {
      if (++depth > MAX_DEPTH) throw new ValidationError("Content is nested too deeply");
    },
    onclosetag: () => void depth--,
  });
  parser.end(html);
}

const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "h1", "h2", "h3", "strong", "b", "em", "i", "u", "s",
    "ul", "ol", "li", "blockquote", "code", "pre", "hr", "a",
  ],
  // rel and target are always overwritten by the transform below.
  allowedAttributes: { a: ["href", "rel", "target"], ol: ["start"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, { href }) => {
      // Only absolute URLs: a relative link has no scheme to check.
      const safe = href && /^(https?|mailto):/i.test(href.trim());
      const attribs: sanitizeHtml.Attributes = safe
        ? { href: href.trim(), rel: "noopener noreferrer", target: "_blank" }
        : {};
      return { tagName, attribs };
    },
    ol: (tagName, { start }) => {
      const attribs: sanitizeHtml.Attributes = /^-?\d{1,9}$/.test(start ?? "") ? { start } : {};
      return { tagName, attribs };
    },
  },
};

export function sanitizeContent(html: string) {
  assertNestingDepth(html);
  return sanitizeHtml(html.replaceAll("\0", ""), options);
}
