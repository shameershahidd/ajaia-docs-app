const BLOCK_TAG = /^<\/?(p|h[1-6]|ul|ol|li|blockquote|pre|hr|br|div)\b/i;

/**
 * Removes source formatting whitespace before parsing with preserveWhitespace.
 * The editor never writes line breaks or indentation outside <pre> (it uses <br>),
 * so a whitespace run containing one is formatting. Plain runs of spaces were
 * typed by the user and are left alone.
 */
export function normalizeSourceWhitespace(html: string) {
  // Odd entries are tags or whole <pre> blocks; even entries are text.
  const parts = html.split(/(<pre\b[\s\S]*?<\/pre>|<[^>]*>)/i);
  return parts
    .map((part, i) => {
      if (i % 2 === 1) return part;
      const before = parts[i - 1];
      const after = parts[i + 1];
      return part.replace(/[ \t]*[\r\n\t][ \t\r\n]*/g, (run, offset: number) => {
        const atBlockStart = offset === 0 && (!before || BLOCK_TAG.test(before));
        const atBlockEnd = offset + run.length === part.length && (!after || BLOCK_TAG.test(after));
        return atBlockStart || atBlockEnd ? "" : " ";
      });
    })
    .join("");
}

/** `true` keeps repeated spaces. Not "full", which would also keep line breaks. */
export const parseOptions = { preserveWhitespace: true } as const;
