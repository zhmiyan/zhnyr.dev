import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { makeApp } from "../server/app.js";
test("ships the 3D world, mission and touch controls using a closed local module graph", async () => {
  const app = makeApp({ origin: "http://harbor.test", file: ":memory:" });
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  const base = `http://127.0.0.1:${app.http.address().port}/`;
  try {
    const res = await fetch(base);
    assert.equal(res.status, 200, "harbor landing exists");
    assert.match(res.headers.get("cache-control"), /no-transform/);
    const immersion = await fetch(base + "dive.css");
    assert.equal(immersion.status, 200);
    assert.match(immersion.headers.get("content-type"), /text\/css/);
    const poster = await fetch(base + "harbor.webp");
    assert.equal(poster.status, 200, "local harbor poster");
    assert.equal(poster.headers.get("content-type"), "image/webp");
    const html = await res.text();
    for (const id of [
      "solo",
      "create",
      "stage",
      "interact",
      "journal",
      "stick",
      "rise",
      "sink",
      "air",
      "face",
      "upgrade",
      "recall",
      "whalesong",
      "open-map",
      "chart",
      "chorus",
      "pulse",
      "atlas",
      "sound",
      "trial",
      "compass-needle",
      "air-gauge",
      "logbook",
      "log-toggle",
      "close-log",
    ])
      assert.ok(html.includes(`id="${id}"`), id);
    const seen = new Set();
    async function read(path) {
      if (seen.has(path)) return;
      seen.add(path);
      const r = await fetch(base + path);
      assert.equal(r.status, 200, path);
      for (const m of (await r.text()).matchAll(
        /(?:from\s*|import\(\s*)['"](\.\.?\/[^'"]+)['"]/g,
      ))
        await read(new URL(m[1], base + path).pathname.slice(1));
    }
    await read("main.js");
    for (const f of [
      "scene.js",
      "scenery.js",
      "sound.js",
      "reef.js",
      "shared/lantern.js",
      "shared/whalesong.js",
      "content/soundings.js",
      "song-ui.js",
      "sanctuary.js",
      "models.js",
      "shared/world.js",
      "content/tideglass.js",
      "vendor/three.module.js",
    ])
      assert.ok(seen.has(f), f);
  } finally {
    await app.stop();
  }
});
