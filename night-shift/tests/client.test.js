import test from "node:test";
import assert from "node:assert/strict";
import { makeServer } from "../server/app.js";
import { once } from "node:events";
test("the lobby and both role screens are served with local module imports", async (t) => {
  const app = makeServer({ origin: "http://night.test" });
  app.http.listen(0, "127.0.0.1");
  await once(app.http, "listening");
  t.after(() => app.stop());
  const base = `http://127.0.0.1:${app.http.address().port}/`;
  const page = await fetch(base);
  assert.equal(page.status, 200, "lobby exists");
  assert.match(
    page.headers.get("cache-control"),
    /\bno-transform\b/,
    "the edge must not inject third-party scripts into the game lobby",
  );
  const html = await page.text();
  assert.match(html, /id="solo"/, "an empty lobby still offers a solo hunt");
  for (const id of [
    "create",
    "open-rooms",
    "room-list",
    "maps",
    "hide-solo",
    "lookout",
    "camera",
    "bluff",
    "danger",
    "where",
    "room-name",
    "hunt",
    "stock",
    "result",
    "again",
  ])
    assert.ok(html.includes(`id="${id}"`));
  assert.doesNotMatch(html, /copy invite|room code|invite.only/i);
  for (const id of [
    "zoom",
    "aim-tag",
    "fullscreen",
    "menu",
    "pause",
    "sensitivity",
    "resume",
    "thumb",
    "fire",
  ])
    assert.ok(html.includes(`id="${id}"`), `missing hunter affordance ${id}`);
  const seen = new Set();
  async function module(path) {
    if (seen.has(path)) return;
    seen.add(path);
    const res = await fetch(base + path);
    assert.equal(res.status, 200, `served ${path}`);
    const src = await res.text();
    for (const m of src.matchAll(
      /(?:from\s+|import\(\s*)['"](\.\.?\/[^'"]+)['"]/g,
    ))
      await module(new URL(m[1], base + path).pathname.slice(1));
  }
  for (const path of ["app.js", "controls.js", "scene.js", "shop.js"])
    await module(path);
  assert.equal((await fetch(base + "style.css")).status, 200);
  for (const name of [
    "pantry",
    "chilled",
    "labels",
    "flavors",
    "ads",
    "rain",
    "shop",
  ]) {
    const asset = await fetch(base + `art/${name}.webp`);
    assert.equal(asset.status, 200, `missing grocery texture ${name}`);
    assert.equal(asset.headers.get("content-type"), "image/webp");
    assert.equal(
      Buffer.from(await asset.arrayBuffer()).toString("ascii", 8, 12),
      "WEBP",
    );
  }
});
