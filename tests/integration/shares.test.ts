import { beforeEach, describe, expect, it } from "vitest";
import { context, email, request, reset, signInAs, type Name } from "./helpers";
import { DELETE, PATCH } from "@/app/api/documents/[id]/shares/[userId]/route";
import { GET, POST } from "@/app/api/documents/[id]/shares/route";
import { GET as getDocument, PATCH as patchDocument } from "@/app/api/documents/[id]/route";
import { db } from "@/lib/db";

let docId: string;
let users: Record<Name, string>;

beforeEach(async () => {
  ({ docId, users } = await reset());
  await signInAs("owner");
});

const list = () => GET(request("GET"), context({ id: docId }));
const add = (body: unknown) => POST(request("POST", body), context({ id: docId }));
const change = (userId: string, role: string) =>
  PATCH(request("PATCH", { role }), context({ id: docId, userId }));
const revoke = (userId: string) => DELETE(request("DELETE"), context({ id: docId, userId }));
const read = () => getDocument(request("GET"), context({ id: docId }));
const roleOf = async (userId: string) =>
  (await db.documentShare.findFirst({ where: { documentId: docId, userId } }))?.role;

describe("sharing", () => {
  it("lets the owner share, update and revoke without changing the version", async () => {
    const before = await db.document.findUniqueOrThrow({ where: { id: docId } });

    const created = await add({ email: `  ${email("stranger").toUpperCase()} `, role: "VIEWER" });
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({
      userId: users.stranger,
      name: "stranger",
      email: email("stranger"),
      role: "VIEWER",
    });

    const again = await add({ email: email("stranger"), role: "EDITOR" });
    expect(again.status).toBe(200);
    expect(await roleOf(users.stranger)).toBe("EDITOR");

    expect((await change(users.stranger, "VIEWER")).status).toBe(200);
    expect(await roleOf(users.stranger)).toBe("VIEWER");

    const listed = await (await list()).json();
    expect(listed.owner).toEqual({ name: "owner", email: email("owner") });
    expect(listed.shares).toHaveLength(3);

    expect((await revoke(users.stranger)).status).toBe(200);
    expect(await roleOf(users.stranger)).toBeUndefined();
    expect((await revoke(users.stranger)).status).toBe(404);
    expect((await change(users.stranger, "EDITOR")).status).toBe(404);

    const after = await db.document.findUniqueOrThrow({ where: { id: docId } });
    expect([after.version, after.updatedAt]).toEqual([before.version, before.updatedAt]);
  });

  it.each([
    ["editor", 403],
    ["viewer", 403],
    ["stranger", 404],
    [null, 401],
  ] as const)("refuses every share route for %s with %i", async (name, status) => {
    await signInAs(name);
    const responses = [
      await list(),
      await add({ email: email("stranger"), role: "EDITOR" }),
      await change(users.viewer, "EDITOR"),
      await revoke(users.editor),
    ];
    expect(responses.map((r) => r.status)).toEqual([status, status, status, status]);
    expect([await roleOf(users.viewer), await roleOf(users.editor)]).toEqual(["VIEWER", "EDITOR"]);
  });

  it.each([
    [{ email: "nobody@test.dev", role: "VIEWER" }, "No user found with that email"],
    [{ email: "owner@test.dev", role: "VIEWER" }, "You already own this document"],
    [{ email: "not-an-email", role: "VIEWER" }, "Invalid request body"],
    [{ email: "stranger@test.dev", role: "OWNER" }, "Invalid request body"],
  ])("rejects %o", async (body, message) => {
    const response = await add(body);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe(message);
  });

  it("removes read access on revoke", async () => {
    await signInAs("viewer");
    expect((await read()).status).toBe(200);
    await signInAs("owner");
    await revoke(users.viewer);
    await signInAs("viewer");
    expect((await read()).status).toBe(404);
  });

  it("refuses a save from a downgraded editor", async () => {
    await change(users.editor, "VIEWER");
    await signInAs("editor");
    const response = await patchDocument(
      request("PATCH", { content: "<p>late</p>", baseVersion: 1 }),
      context({ id: docId }),
    );
    expect(response.status).toBe(403);
  });
});
