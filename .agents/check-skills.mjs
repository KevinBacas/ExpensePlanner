import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { accessSync, constants, lstatSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "skills");
const { sources, skills } = JSON.parse(readFileSync(join(here, "skills.lock.json"), "utf8"));

function digest(directory) {
  assert(lstatSync(directory).isDirectory(), directory);
  const hash = createHash("sha256");
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    const stat = lstatSync(path);
    assert(stat.isFile() || stat.isDirectory(), path);
    const value = stat.isDirectory()
      ? digest(path)
      : createHash("sha256").update(readFileSync(path)).digest("hex");
    hash.update(JSON.stringify([name, stat.isDirectory(), value]));
  }
  return hash.digest("hex");
}

assert.deepEqual(readdirSync(root).sort(), Object.keys(skills).sort(), "Inventaire inattendu");
for (const [name, { source, path, sha256 }] of Object.entries(skills)) {
  const folder = join(root, name);
  assert.match(sources[source], /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/tree\/[a-f0-9]{40}$/);
  assert.match(path, /^[.\w/-]+$/);
  assert.equal(digest(folder), sha256, name + " a changé");
  const header = readFileSync(join(folder, "SKILL.md"), "utf8").split("---")[1];
  assert.equal(header.match(/^name: (.+)$/m)?.[1], name);
  assert.match(header, /^description:\s+\S/m);
}
if (skills.impeccable && process.platform !== "win32") {
  accessSync(join(root, "impeccable/scripts/impeccable"), constants.X_OK);
}
console.log(Object.keys(skills).length + " skills locaux vérifiés.");
