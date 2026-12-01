import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { crc32, createZip } from "./zip";

describe("zip", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("writes an archive other tools can read back", async () => {
    const enc = new TextEncoder();
    const files = [
      { name: "tnc-qa-01.png", data: enc.encode("first slide") },
      { name: "tnc-qa-02.png", data: new Uint8Array([0, 255, 1, 254, 2]) },
    ];
    const blob = createZip(files, new Date(2026, 11, 1, 10, 30));
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "zip-")), "test.zip");
    fs.writeFileSync(file, Buffer.from(await blob.arrayBuffer()));

    const out = execFileSync(
      "python3",
      ["-c", "import sys,zipfile,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps({n:list(z.read(n)) for n in z.namelist()}))", file],
      { encoding: "utf8" },
    );
    const read = JSON.parse(out) as Record<string, number[]>;
    expect(Object.keys(read)).toEqual(["tnc-qa-01.png", "tnc-qa-02.png"]);
    expect(read["tnc-qa-01.png"]).toEqual([...files[0].data]);
    expect(read["tnc-qa-02.png"]).toEqual([0, 255, 1, 254, 2]);
  });
});
