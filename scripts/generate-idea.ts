/**
 * Runs the idea engine from the terminal, the same code the /admin/ideas page uses.
 *   npm run idea -- "Your idea" [--notes "details only you know"] [--out file.json]
 */
import { writeFileSync } from "node:fs";
import { generatePack } from "@/lib/engine/generate";
import { packToMarkdown } from "@/lib/engine/markdown";
import { FORMAT_IDS, type FormatId } from "@/lib/engine/schema";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Fine when the variables are already in the environment.
}

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args.splice(i, 2)[1];
};
const notes = flag("notes");
// e.g. --formats carousel,reel (default: all)
const formats = flag("formats")
  ?.split(",")
  .map((f) => f.trim())
  .filter((f): f is FormatId => (FORMAT_IDS as readonly string[]).includes(f));
const out = flag("out");
const idea = args.join(" ").trim();
if (!idea) {
  console.error('Usage: npm run idea -- "Your idea" [--notes "..."] [--out pack.json]');
  process.exit(1);
}

async function main() {
  const started = Date.now();
  const pack = await generatePack({ idea, notes, formats }, { onProgress: (n) => process.stderr.write(`\rWriting… ${n} characters`) });
  process.stderr.write(`\rDone in ${Math.round((Date.now() - started) / 1000)}s.            \n`);

  if (out) writeFileSync(out, JSON.stringify({ idea, notes, pack }, null, 2));
  console.log(packToMarkdown(idea, pack));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
