import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveQueue, type Doc, type Fields, type SaveRequest, type SaveResponse } from "./save-queue";

const initial: Doc = { title: "T", content: "C", version: 1 };
const ok = (version: number, title = "T"): SaveResponse => ({ status: 200, data: { version, title } });
const conflict = (current: Doc): SaveResponse => ({ status: 409, data: { details: { current } } });
const theirs: Doc = { title: "their title", content: "their content", version: 5 };

function setup() {
  const requests: SaveRequest[] = [];
  const replies: ((response: SaveResponse) => void)[] = [];
  const remote: Fields[] = [];
  const queue = new SaveQueue({
    initial,
    onState: () => {},
    onRemote: (fields) => remote.push(fields),
    send: (request) => {
      requests.push(request);
      return new Promise((resolve) => replies.push(resolve));
    },
  });
  const reply = async (response: SaveResponse) => {
    replies.shift()!(response);
    await vi.advanceTimersByTimeAsync(0);
  };
  const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  const status = () => queue.state.status;
  return { queue, requests, remote, reply, wait, status };
}

describe("SaveQueue", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("adopts a newer server copy only when nothing is unsaved", async () => {
    const t = setup();
    t.queue.adopt({ ...initial, content: "newer", version: 3 });
    expect(t.remote).toEqual([{ content: "newer" }]);
    t.queue.adopt({ ...initial, content: "older", version: 2 });
    t.queue.edit({ content: "mine" });
    t.queue.adopt({ ...initial, content: "newest", version: 4 });
    expect(t.remote).toHaveLength(1);
    await t.wait(1000);
    expect(t.requests).toEqual([{ content: "mine", baseVersion: 3 }]);
  });

  it("coalesces edits within the debounce window", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(900);
    t.queue.edit({ content: "ab" });
    t.queue.edit({ title: "new" });
    await t.wait(999);
    expect(t.requests).toEqual([]);
    expect(t.status()).toBe("unsaved");
    await t.wait(1);
    expect(t.requests).toEqual([{ content: "ab", title: "new", baseVersion: 1 }]);
    await t.reply(ok(2, "new"));
    expect(t.status()).toBe("saved");
    expect(t.queue.hasUnsaved()).toBe(false);
  });

  it("runs one save at a time, then one follow-up with the latest content", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(1000);
    t.queue.edit({ content: "b" });
    await t.wait(5000);
    t.queue.edit({ content: "c" });
    void t.queue.flush();
    expect(t.requests).toHaveLength(1);
    await t.reply(ok(2));
    expect(t.requests).toEqual([
      { content: "a", baseVersion: 1 },
      { content: "c", baseVersion: 2 },
    ]);
    await t.reply(ok(3));
    expect(t.status()).toBe("saved");
  });

  it("flush saves immediately and resolves once everything is saved", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    const done = t.queue.flush();
    t.queue.edit({ title: "x" });
    await t.reply(ok(2));
    await t.reply(ok(3, "x"));
    expect(await done).toBe(true);
    expect(t.requests[1]).toEqual({ title: "x", baseVersion: 2 });
  });

  it("backs off on network and server errors, capped at 30 s", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(1000);
    for (const [i, delay] of [1000, 2000, 4000, 8000, 16000, 30000, 30000].entries()) {
      await t.reply({ status: i % 2 ? 503 : 0, data: null });
      expect(t.status()).toBe("retrying");
      await t.wait(delay - 1);
      expect(t.requests).toHaveLength(i + 1);
      await t.wait(1);
      expect(t.requests).toHaveLength(i + 2);
    }
    await t.reply(ok(2));
    expect(t.status()).toBe("saved");
  });

  it("keeps the backoff while editing, and sends the newest content on manual retry", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(1000);
    await t.reply({ status: 0, data: null });
    t.queue.edit({ content: "b" });
    expect(t.status()).toBe("retrying");
    void t.queue.flush();
    expect(t.requests[1]).toEqual({ content: "b", baseVersion: 1 });
  });

  it.each([400, 413])("does not retry a %i", async (code) => {
    const t = setup();
    t.queue.edit({ content: "a" });
    const done = t.queue.flush();
    await t.reply({ status: code, data: { error: "nope" } });
    await t.wait(60_000);
    expect(await done).toBe(false);
    expect(t.requests).toHaveLength(1);
    expect(t.queue.state).toEqual({ status: "failed", error: "nope" });
    expect(t.queue.hasUnsaved()).toBe(true);
  });

  it.each([
    [403, "forbidden"],
    [404, "forbidden"],
    [401, "expired"],
  ])("stops for good on %i", async (code, expected) => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(1000);
    await t.reply({ status: code, data: null });
    t.queue.edit({ content: "b" });
    expect(await t.queue.flush()).toBe(false);
    await t.wait(60_000);
    expect(t.requests).toHaveLength(1);
    expect(t.status()).toBe(expected);
  });

  async function inConflict(fields: Fields) {
    const t = setup();
    t.queue.edit(fields);
    await t.wait(1000);
    await t.reply(conflict(theirs));
    return t;
  }

  it("pauses on 409", async () => {
    const t = await inConflict({ content: "mine" });
    t.queue.edit({ content: "mine 2" });
    expect(await t.queue.flush()).toBe(false);
    await t.wait(60_000);
    expect(t.requests).toHaveLength(1);
    expect(t.status()).toBe("conflict");
  });

  it("load latest discards local changes and adopts the server version", async () => {
    const t = await inConflict({ content: "mine" });
    t.queue.loadLatest();
    expect(t.remote).toEqual([{ title: "their title", content: "their content" }]);
    expect(t.queue.hasUnsaved()).toBe(false);
    t.queue.edit({ content: "next" });
    await t.wait(1000);
    expect(t.requests[1]).toEqual({ content: "next", baseVersion: 5 });
  });

  it.each([
    [{ content: "mine" }, { title: "their title" }],
    [{ title: "mine" }, { content: "their content" }],
  ])("keep mine overwrites only changed fields: %o", async (mine, adopted) => {
    const t = await inConflict(mine);
    void t.queue.keepMine();
    expect(t.requests[1]).toEqual({ ...mine, baseVersion: 5 });
    expect(t.remote).toEqual([adopted]);
  });

  it("treats a 409 against its own lost write as saved", async () => {
    const t = setup();
    t.queue.edit({ content: "a" });
    await t.wait(1000);
    await t.reply({ status: 0, data: null });
    await t.wait(1000);
    await t.reply(conflict({ title: "T", content: "a", version: 2 }));
    expect(t.status()).toBe("saved");
  });

  it("still conflicts when an untouched field differs", async () => {
    const t = setup();
    t.queue.edit({ title: "same" });
    await t.wait(1000);
    await t.reply(conflict({ title: "same", content: "changed by them", version: 2 }));
    expect(t.status()).toBe("conflict");
  });
});
