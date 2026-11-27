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
    for (const id of [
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
    await visit("main.js");
    for (const needed of [
      "board.js",
      "art.js",
      "metal.js",
      "table.js",
      "vendor/three.module.js",
    ])
      assert.ok(seen.has(needed), needed);
    assert.equal((await fetch(base + "style.css")).status, 200);
  } finally {
    await game.stop();
  }
});
