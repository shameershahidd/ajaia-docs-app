import { beforeEach, describe, expect, it } from "vitest";
import { context, request, reset, signInAs } from "./helpers";
import { PATCH } from "@/app/api/documents/[id]/route";
import { db } from "@/lib/db";

let docId: string;

beforeEach(async () => {
  ({ docId } = await reset());
  await signInAs("editor");
});

const save = (content: string, baseVersion: number) =>
  PATCH(request("PATCH", { content, baseVersion }), context({ id: docId }));
const patchWithId = (id: string) =>
  PATCH(request("PATCH", { title: "x", baseVersion: 1 }), context({ id }));
const stored = () => db.document.findUniqueOrThrow({ where: { id: docId } });

describe("document saves", () => {
  it("rejects a stale version with 409 and the current document", async () => {
    expect((await save("<p>one</p>", 1)).status).toBe(200);
    const stale = await save("<p>two</p>", 1);
    expect(stale.status).toBe(409);
    expect((await stale.json()).details.current).toMatchObject({ content: "<p>one</p>", version: 2 });
  });

  it("lets exactly one of two concurrent saves succeed", async () => {
    for (let round = 1; round <= 5; round++) {
      const responses = await Promise.all([save("<p>a</p>", round), save("<p>b</p>", round)]);
      expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
      const winner = responses[0].status === 200 ? "<p>a</p>" : "<p>b</p>";
      expect(await stored()).toMatchObject({ content: winner, version: round + 1 });
    }
  });

  it("sanitizes on save", async () => {
    const payload =
      '<p onclick="x()">hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">l</a></p>';
    expect((await save(payload, 1)).status).toBe(200);
    expect((await stored()).content).toBe("<p>hi<a>l</a></p>");
  });

  it("treats a malformed id as not found and refuses absurd nesting", async () => {
    const response = await patchWithId("a\0b");
    expect(response.status).toBe(404);
    expect((await save("<b>".repeat(5000), 1)).status).toBe(400);
  });
});
