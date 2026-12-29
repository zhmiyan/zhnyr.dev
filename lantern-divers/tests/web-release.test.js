import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
test("a new browser build pins local assets without packaging the room server or guest journals", async () => {
  const tmp = await mkdtemp(join(tmpdir(), "lantern-ui-")),
    out = join(tmp, "web"),
    rev = "c".repeat(40);
  const run = () =>
    spawnSync(process.execPath, ["scripts/build-web.mjs", rev, out], {
      encoding: "utf8",
    });
  try {
    assert.equal(run().status, 0, "build the browser-only delivery");
    const html = await readFile(join(out, "entry.html"), "utf8");
    for (const f of [
      "main.js",
      "style.css",
      "dive.css",
      "song.css",
      "finder.css",
      "album.css",
    ])
      assert.ok(html.includes(`"./ui/${rev}/${f}"`));
    for (const path of [
      "song.css",
      "song-ui.js",
      "viewfinder.js",
      "album.js",
      "nightreef.js",
      "flashfin.js",
      "shared/afterglow.js",
      "shared/crossing.js",
      "harbor.js",
      "shared/nets.js",
      "nets.css",
      "skiff.js",
      "star-ui.js",
      "starfall.css",
      "shared/twins.js",
      "foxfire.css",
      "shared/foxfire.js",
      "fox-ui.js",
      "shrine.js",
      "lantern-bay.webp",
      "nori.webp",
      "pocket.css",
      "pocket-ui.js",
      "aquarium.js",
      "shared/pocket.js",
      "lagoon.webp",
      "residents.webp",
      "twins.css",
      "twin-ui.js",
      "skyloom.js",
      "shared/pilot.js",
      "pilot-ui.js",
      "pilot.css",
      "shared/bloom.js",
      "gardens.js",
      "bloom-ui.js",
      "bloom.css",
      "shared/starfall.js",
      "kites.js",
      "net-ui.js",
      "finder.css",
      "album.css",
      "chart.js",
      "sanctuary.js",
      "shared/whalesong.js",
      "shared/notebook.js",
      "content/soundings.js",
    ]) {
      const src = path.includes("/") ? path : `client/${path}`;
      assert.deepEqual(
        await readFile(join(out, "assets", path)),
        await readFile(src),
      );
    }
    assert.deepEqual((await readdir(out)).sort(), ["assets", "entry.html"]);
    const dirs = (await readdir(join(out, "assets"), { withFileTypes: true }))
      .filter((x) => x.isDirectory())
      .map((x) => x.name)
      .sort();
    assert.deepEqual(dirs, ["content", "shared", "vendor"]);
    assert.equal(
      await readFile(join(out, "assets/look.js"), "utf8"),
      await readFile("client/look.js", "utf8"),
    );
    assert.equal(
      await readFile(join(out, "assets/shared/world.js"), "utf8"),
      await readFile("shared/world.js", "utf8"),
    );
    assert.notEqual(run().status, 0, "never mutate a previously built release");
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});
