#!/usr/bin/env node
/**
 * Create a login for the /admin studio.
 *
 *   npm run admin:user -- olumide
 *
 * Asks for a password (not shown as you type) and prints a line like
 *   olumide=scrypt:…:…
 * Add it to the ADMIN_USERS environment variable (comma-separate several users), e.g.
 *   ADMIN_USERS=olumide=scrypt:…,tosin=scrypt:…
 * Only the hash is stored; the password itself is never saved anywhere.
 */
import { randomBytes, scrypt } from "node:crypto";
import readline from "node:readline";

const name = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[a-z0-9._-]{2,32}$/.test(name)) {
  console.error("Usage: npm run admin:user -- <username>   (letters, numbers, . _ -)");
  process.exit(1);
}

function ask(prompt) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(prompt)) rl.output.write(s);
    };
    rl.question(prompt, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const password = await ask("Password (12+ characters): ");
if (password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
if ((await ask("Repeat password: ")) !== password) {
  console.error("Passwords don't match.");
  process.exit(1);
}

const salt = randomBytes(16);
scrypt(password, salt, 64, (err, hash) => {
  if (err) throw err;
  console.log(`\n${name}=scrypt:${salt.toString("hex")}:${hash.toString("hex")}\n`);
  if (!process.env.ADMIN_SESSION_SECRET) {
    console.log(`Also set a session secret once, e.g.\nADMIN_SESSION_SECRET=${randomBytes(32).toString("base64url")}\n`);
  }
});
