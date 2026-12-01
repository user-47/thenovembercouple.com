import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adminNames, createSession, readSession } from "./session";

describe("admin sessions", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-secret-that-is-long-enough-123456");
    vi.stubEnv("ADMIN_USERS", "olumide=scrypt:aa:bb,Tosin=scrypt:cc:dd");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("lists usernames in lower case", () => {
    expect(adminNames()).toEqual(["olumide", "tosin"]);
  });

  it("accepts a session it signed", async () => {
    const token = await createSession("olumide");
    expect((await readSession(token))?.u).toBe("olumide");
  });

  it("rejects a tampered payload", async () => {
    const [, sig] = (await createSession("olumide")).split(".");
    const forged = btoa(JSON.stringify({ u: "olumide", exp: 9999999999 })).replace(/=+$/, "");
    expect(await readSession(`${forged}.${sig}`)).toBeNull();
  });

  it("rejects a session signed with another secret", async () => {
    const token = await createSession("olumide");
    vi.stubEnv("ADMIN_SESSION_SECRET", "a-completely-different-secret-9876543210");
    expect(await readSession(token)).toBeNull();
  });

  it("rejects users who have been removed", async () => {
    const token = await createSession("tosin");
    vi.stubEnv("ADMIN_USERS", "olumide=scrypt:aa:bb");
    expect(await readSession(token)).toBeNull();
  });

  it("expires after seven days", async () => {
    vi.useFakeTimers();
    const token = await createSession("olumide");
    vi.setSystemTime(Date.now() + 8 * 24 * 60 * 60 * 1000);
    expect(await readSession(token)).toBeNull();
  });

  it("refuses to work with a short secret", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "short");
    await expect(createSession("olumide")).rejects.toThrow();
    expect(await readSession("anything.here")).toBeNull();
  });
});
