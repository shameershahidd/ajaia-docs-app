import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signSession, verifySession } from "./session";

const SECRET = "test-secret-that-is-at-least-32-characters";

describe("session", () => {
  beforeEach(() => {
    vi.stubEnv("SESSION_SECRET", SECRET);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("round-trips the user id", async () => {
    expect(await verifySession(await signSession("user-1"))).toEqual({ userId: "user-1" });
  });

  it("rejects a missing, malformed, or tampered token", async () => {
    const [header, , signature] = (await signSession("user-1")).split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "user-2", exp: 4102444800 })).toString("base64url");
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession("nope")).toBeNull();
    expect(await verifySession(`${header}.${forged}.${signature}`)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const token = await signSession("user-1");
    vi.stubEnv("SESSION_SECRET", "a-different-secret-of-sufficient-length");
    expect(await verifySession(token)).toBeNull();
  });

  it("rejects an algorithm other than HS256", async () => {
    const token = await new SignJWT()
      .setProtectedHeader({ alg: "HS384" })
      .setSubject("user-1")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SECRET + SECRET));
    vi.stubEnv("SESSION_SECRET", SECRET + SECRET);
    expect(await verifySession(token)).toBeNull();
  });

  it("expires after 7 days", async () => {
    vi.useFakeTimers();
    const token = await signSession("user-1");
    vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000 - 1000);
    expect(await verifySession(token)).not.toBeNull();
    vi.advanceTimersByTime(2000);
    expect(await verifySession(token)).toBeNull();
  });

  it("fails loudly without a secret", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    await expect(verifySession("anything")).rejects.toThrow("SESSION_SECRET");
  });
});
