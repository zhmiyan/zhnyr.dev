import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { makeServer } from "../server/app.js";
test("the café ships both modes, accessible controls, no CDN and its complete browser module graph", async () => {
  const game = await makeServer({ origin: "http://cap.test" });
  game.http.listen(0, "127.0.0.1");
  await once(game.http, "listening");
  const base = `http://127.0.0.1:${game.http.address().port}/`;
  try {
    const page = await fetch(base);
    assert.equal(page.status, 200, "playable landing page exists");
    assert.match(page.headers.get("cache-control"), /no-transform/);
    const html = await page.text();
    const version = JSON.parse(
      await (
        await import("node:fs/promises")
      ).readFile(new URL("../package.json", import.meta.url)),
    ).version;
    assert.equal(version, "1.2.0");
    assert.ok(html.includes("v" + version));
    assert.equal(
      await (await fetch(base + "health")).text(),
      `bottle-cap-cup: ok v${version}`,
    );
    const dir = `v${version}/`;
    for (const name of ["main.js", "style.css", "bay.webp", "twins.webp"])
      assert.ok(html.includes(`"./${dir}${name}"`), `versioned ${name}`);
    assert.equal((await fetch(base + dir + "server/app.js")).status, 404);
    assert.equal((await fetch(base + dir + "tables")).status, 404);
    for (const image of [
      "bay.webp",
      "twins.webp",
      "claw.webp",
      "boba.webp",
      "zest.webp",
      "sail.webp",
      "sea.webp",
    ]) {
      const res = await fetch(base + dir + image);
      assert.equal(res.headers.get("content-type"), "image/webp");
      const bytes = Buffer.from(await res.arrayBuffer());
      assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    }
    assert.equal((await fetch(base + "server/app.js")).status, 404);
    for (const id of [
      "hunt",
      "dock",
      "monsters",
      "hunt-solo",
      "hunt-party",
      "burst",
      "mend",
      "trophy",
      "raid-hud",
      "star-run",
      "map",
      "stops",
      "depart",
      "retry",
      "foils",
      "route",
      "guide",
      "replay",
      "ticket",
      "solo",
      "create",
      "tables",
      "board",
      "launch",
      "angle",
      "power",
      "result",
      "again",
    ])
      assert.ok(html.includes(`id="${id}"`), id);
    const seen = new Set();
    async function visit(path) {
      if (seen.has(path)) return;
      seen.add(path);
      const r = await fetch(base + path);
      assert.equal(r.status, 200, path);
      const source = await r.text();
      for (const m of source.matchAll(
        /(?:from\s*|import\(\s*)["'](\.\.?\/[^"']+)["']/g,
      ))
        await visit(new URL(m[1], base + path).pathname.slice(1));
    }
    await visit(dir + "main.js");
    for (const needed of [
      "board.js",
      "art.js",
      "metal.js",
      "table.js",
      "vendor/three.module.js",
    ])
      assert.ok(seen.has(dir + needed), needed);
    assert.equal((await fetch(base + dir + "style.css")).status, 200);
  } finally {
    await game.stop();
  }
});
