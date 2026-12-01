/**
 * Admin sessions: an HMAC-signed, expiring cookie. Uses Web Crypto only, so it runs in
 * middleware (edge) and in route handlers alike.
 *
 * Env:
 *   ADMIN_SESSION_SECRET  random string, 32+ characters. Changing it signs everyone out.
 *   ADMIN_USERS           "name=scrypt:salt:hash,name2=…" (create entries with `npm run admin:user`)
 */
export const SESSION_COOKIE = "tnc_admin";
export const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();

const toB64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function sessionSecret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

/** Usernames allowed in (no password checks here, so it's safe for middleware). */
export function adminNames(): string[] {
  return (process.env.ADMIN_USERS ?? "")
    .split(",")
    .map((e) => e.split("=")[0]?.trim().toLowerCase())
    .filter((n): n is string => Boolean(n));
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSession(user: string): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not set");
  const payload = toB64url(enc.encode(JSON.stringify({ u: user, exp: Math.floor(Date.now() / 1000) + SESSION_TTL })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(payload)));
  return `${payload}.${toB64url(sig)}`;
}

/** Returns the session if the cookie is genuine, unexpired, and the user is still listed. */
export async function readSession(token: string | undefined): Promise<{ u: string; exp: number } | null> {
  const secret = sessionSecret();
  if (!secret || !token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { u: string; exp: number };
    if (typeof data.u !== "string" || typeof data.exp !== "number" || data.exp < Date.now() / 1000) return null;
    return adminNames().includes(data.u) ? data : null;
  } catch {
    return null;
  }
}
