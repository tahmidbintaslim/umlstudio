// Smoke-check the package manifest and payload without creating or publishing an archive.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("./", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const [packed] = JSON.parse(execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts", "--offline"], {
  cwd: dir,
  encoding: "utf8",
}));
assert.equal(packed.id, `${manifest.name}@${manifest.version}`);
const files = new Map(packed.files.map((file) => [file.path, file]));

for (const [name, path] of Object.entries(manifest.bin)) {
  const entry = files.get(path.replace(/^\.\//, ""));
  assert.ok(entry, `${name}: npm package is missing CLI entry ${path}`);
  assert.ok(entry.mode & 0o111, `${name}: npm package CLI entry is not executable`);
}
assert.ok(files.has(manifest.exports.replace(/^\.\//, "")), "npm package is missing the library export");
assert.ok(files.has("README.md"), "npm package is missing the README");
console.log(`Checked ${packed.id} npm contents (no publish)`);
