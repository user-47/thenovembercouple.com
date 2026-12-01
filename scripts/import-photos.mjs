#!/usr/bin/env node
/**
 * Import photos into the site's image library.
 *
 *   npm run photos:import                    # reads public/images/image_library/
 *   npm run photos:import -- path/to/folder  # or any folder
 *
 * For each photo (HEIC, JPEG or PNG) it writes public/images/library/<id>.jpg:
 * rotated upright, at most 2000 px on the long edge, and with ALL metadata removed
 * (iPhone photos carry GPS location; none of it is kept). It then updates
 * content/library.json, keeping any alt text and tags already written there.
 *
 * Needs macOS (HEIC is decoded with the built-in `sips`) and `sharp`, which Next.js installs.
 * The originals folder is git-ignored, so only the cleaned copies are committed.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const srcDir = path.resolve(process.argv[2] ?? path.join(root, "public/images/image_library"));
const outDir = path.join(root, "public/images/library");
const manifestPath = path.join(root, "content/library.json");
const MAX = 2000;

const existing = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : [];
const byId = new Map(existing.map((e) => [e.id, e]));
fs.mkdirSync(outDir, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tnc-photos-"));

const files = fs
  .readdirSync(srcDir)
  .filter((f) => /\.(heic|heif|jpe?g|png)$/i.test(f))
  .sort();

let added = 0;
for (const file of files) {
  const id = path
    .parse(file)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const src = path.join(srcDir, file);
  const out = path.join(outDir, `${id}.jpg`);

  // Capture date only (no location) for sorting in the studio.
  let takenAt;
  try {
    const m = execFileSync("sips", ["-g", "creation", src], { encoding: "utf8" }).match(/creation: (\d{4}):(\d{2}):(\d{2})/);
    if (m) takenAt = `${m[1]}-${m[2]}-${m[3]}`;
  } catch {}

  let input = src;
  if (/\.(heic|heif)$/i.test(file)) {
    input = path.join(tmp, `${id}.jpg`);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "95", src, "--out", input], { stdio: "ignore" });
  }

  // sharp drops all EXIF/XMP/IPTC (including GPS) unless asked to keep it.
  const info = await sharp(input)
    .rotate()
    .resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true })
    .withIccProfile("srgb")
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(out);

  const prev = byId.get(id);
  if (!prev) added++;
  byId.set(id, {
    id,
    src: `/images/library/${id}.jpg`,
    width: info.width,
    height: info.height,
    ...(takenAt ? { takenAt } : {}),
    alt: prev?.alt ?? "",
    tags: prev?.tags ?? [],
  });
  process.stdout.write(`✓ ${file} → ${id}.jpg (${info.width}×${info.height})\n`);
}

const list = [...byId.values()].sort((a, b) => (a.takenAt ?? "").localeCompare(b.takenAt ?? "") || a.id.localeCompare(b.id));
fs.writeFileSync(manifestPath, JSON.stringify(list, null, 2) + "\n");
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${files.length} photos processed, ${added} new. Library: ${list.length} photos.`);
