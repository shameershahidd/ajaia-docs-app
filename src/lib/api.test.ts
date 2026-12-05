import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { readJson, route } from "./api";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PayloadTooLargeError,
  UnauthorizedError,
  ValidationError,
} from "./errors";

const run = async (thrown: () => unknown) => {
  const response = await route(async () => {
    await thrown();
    return new Response();
  })();
  return { status: response.status, body: await response.json() };
};

const raise = (error: Error) => () => {
  throw error;
};

describe("route", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [new ValidationError(), 400],
    [new UnauthorizedError(), 401],
    [new ForbiddenError(), 403],
    [new NotFoundError(), 404],
    [new ConflictError(), 409],
    [new PayloadTooLargeError(), 413],
  ])("maps %o", async (error, status) => {
    expect(await run(raise(error))).toEqual({ status, body: { error: error.message } });
  });

  it("includes details", async () => {
    const { body } = await run(raise(new ConflictError("Conflict", { current: 1 })));
    expect(body.details).toEqual({ current: 1 });
  });

  it("maps Zod errors and invalid JSON to 400", async () => {
    expect((await run(() => z.string().parse(1))).status).toBe(400);
    const request = new Request("http://test", { method: "PATCH", body: "{" });
    expect((await run(() => readJson(request))).status).toBe(400);
  });

  it("logs unexpected errors without exposing them", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("secret detail");
    expect(await run(raise(error))).toEqual({ status: 500, body: { error: "Something went wrong" } });
    expect(log).toHaveBeenCalledWith(error);
  });
});
