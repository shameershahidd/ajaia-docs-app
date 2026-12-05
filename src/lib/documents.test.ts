import { describe, expect, it, vi } from "vitest";
import { assertContentSize, MAX_CONTENT_BYTES, updateDocumentSchema } from "./documents";
import { relativeTime } from "./relative-time";

vi.mock("@/lib/db", () => ({ db: {} }));

describe("updateDocumentSchema", () => {
  it("trims the title", () => {
    expect(updateDocumentSchema.parse({ title: "  a  ", baseVersion: 1 }).title).toBe("a");
  });

  it.each([
    { baseVersion: 1 },
    { title: "a" },
    { title: "   ", baseVersion: 1 },
    { title: "a".repeat(201), baseVersion: 1 },
    { title: "a\0b", baseVersion: 1 },
    { content: "", baseVersion: 0 },
    { content: "", baseVersion: 1.5 },
  ])("rejects %o", (body) => {
    expect(updateDocumentSchema.safeParse(body).success).toBe(false);
  });

  it("limits content by UTF-8 bytes", () => {
    expect(() => assertContentSize("a".repeat(MAX_CONTENT_BYTES))).not.toThrow();
    expect(() => assertContentSize("é".repeat(MAX_CONTENT_BYTES / 2 + 1))).toThrow("1 MB");
  });
});

describe("relativeTime", () => {
  const now = new Date("2026-03-10T12:00:00Z");
  it.each([
    [30, "just now"],
    [5 * 60, "5 min ago"],
    [3600, "1 hour ago"],
    [3 * 86400, "3 days ago"],
    [30 * 86400, "Feb 8, 2026"],
  ])("formats %i seconds ago", (seconds, expected) => {
    expect(relativeTime(new Date(now.getTime() - seconds * 1000), now)).toBe(expected);
  });
});
