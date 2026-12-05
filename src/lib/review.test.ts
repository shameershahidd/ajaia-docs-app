import { describe, expect, it } from "vitest";
import { ValidationError } from "./errors";
import { convertMarkdown } from "./import";
import { sanitizeContent } from "./sanitize";

describe("deeply nested input", () => {
  it("is rejected quickly instead of tying up the server", () => {
    const start = Date.now();
    expect(() => sanitizeContent("<b>".repeat(100_000))).toThrow(ValidationError);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it.each([">".repeat(20_000), "<div>".repeat(40_000)])("is a validation error from markdown", (input) => {
    expect(() => convertMarkdown(input)).toThrow("nested too deeply");
  });

  it("allows ordinary nesting and long flat documents", () => {
    const nested = "<blockquote>".repeat(50) + "x" + "</blockquote>".repeat(50);
    expect(sanitizeContent(nested)).toBe(nested);
    expect(() => sanitizeContent("<p>a<br></p>".repeat(1000))).not.toThrow();
  });
});
