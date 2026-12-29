import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
test("Foxfire has one visible browser release across the client, ledger and package", () => {
  const v = JSON.parse(read("package.json")).version,
    lock = JSON.parse(read("package-lock.json"));
  assert.equal(v, "1.8.0");
  assert.ok(read("ROADMAP.md").includes("## v1.7.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.6.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.5.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.4.1"));
  assert.ok(read("ROADMAP.md").includes("## v1.4.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.3.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.2.0"));
  assert.ok(read("ROADMAP.md").includes("## v1.1.0"));
  assert.equal(lock.version, v);
  assert.equal(lock.packages[""].version, v);
  assert.ok(read("README.md").includes(`v${v}`));
  assert.ok(read("ROADMAP.md").includes(`## v${v}`));
  const html = read("client/index.html");
  assert.ok(html.includes(`id="revision">v${v}`));
  for (const id of [
    "foxfire",
    "fox-track",
    "fox-tab",
    "fox-sheet",
    "fox-follow",
    "fox-print",
    "fox-save",
    "pocket",
    "reef-open",
    "reef-tank",
    "supper-start",
    "reef-share",
    "reef-file",
    "twin-launch",
    "twin-tab",
    "twin-sheet",
    "flight-card",
    "moth-toggle",
    "guidebook",
    "shore-help",
    "course-tab",
    "course-sheet",
    "leg",
    "recent-log",
    "bloomtide",
    "bloom-tab",
    "garden-sheet",
    "bloom-lights",
    "starfall",
    "skiff",
    "star-launch",
    "star-pulse",
    "lamp-colors",
    "ghost-nets",
    "net-desk",
    "net-tab",
    "arrival",
    "crossing",
    "pilot-note",
    "lamplight",
    "path-lights",
  ])
    assert.equal(html.split(`id="${id}"`).length, 2, id);
});
