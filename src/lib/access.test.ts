import { describe, expect, it, vi } from "vitest";
import { canEdit, canManage, canView, resolveRole } from "./access";

vi.mock("@/lib/db", () => ({ db: {} }));

const doc = {
  ownerId: "owner",
  shares: [
    { userId: "ed", role: "EDITOR" as const },
    { userId: "vi", role: "VIEWER" as const },
  ],
};

describe("access", () => {
  it.each([
    ["owner", "owner", true, true, true],
    ["ed", "editor", true, true, false],
    ["vi", "viewer", true, false, false],
    ["stranger", null, false, false, false],
  ])("resolves %s", (userId, expected, view, edit, manage) => {
    const role = resolveRole(doc, userId);
    expect(role).toBe(expected);
    expect([canView(role), canEdit(role), canManage(role)]).toEqual([view, edit, manage]);
  });
});
