import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const KEYLEN = 64;

/** "scrypt:<salt hex>:<hash hex>" — the format stored in ADMIN_USERS. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

function users(): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of (process.env.ADMIN_USERS ?? "").split(",")) {
    const i = entry.indexOf("=");
    if (i > 0) map.set(entry.slice(0, i).trim().toLowerCase(), entry.slice(i + 1).trim());
  }
  return map;
}

export const hasAdminUsers = () => users().size > 0;

// Compared against when the username is unknown, so both paths take the same time.
const DUMMY = `scrypt:${"0".repeat(32)}:${"0".repeat(KEYLEN * 2)}`;

export async function verifyPassword(name: string, password: string): Promise<boolean> {
  const stored = users().get(name.trim().toLowerCase());
  const [scheme, saltHex, hashHex] = (stored ?? DUMMY).split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length || KEYLEN);
  return Boolean(stored) && actual.length === expected.length && timingSafeEqual(actual, expected);
}
