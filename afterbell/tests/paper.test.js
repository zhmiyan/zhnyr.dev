import { test } from "node:test";
import assert from "node:assert/strict";
import { paperStage } from "../client/paper.js";
import { newShift } from "../game/shift.js";
import { tours } from "../game/express.js";
import { attacks } from "../game/bestiary.js";

test("paper platform cuts out the safe center and repaints an arriving tram", (t) => {
  const fills = [],
    bands = [],
    pens = [];
  let path = [];
  const ctx = new Proxy(
    {
      fillRect() {
        fills.push(this.fillStyle);
      },
      beginPath() {
        path = [];
      },
      ellipse(x, y, rx) {
        path.push(rx);
      },
      fill(rule) {
        if (rule === "evenodd") bands.push(path);
      },
      stroke() {
        pens.push(this.strokeStyle);
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  globalThis.ResizeObserver = class {
    observe() {}
  };
  t.after(() => {
    delete globalThis.document;
    delete globalThis.ResizeObserver;
  });
  const view = paperStage({
    clientWidth: 1005,
    clientHeight: 740,
    replaceChildren() {},
  });
  const s = newShift({ line: "crown", role: "lumi" });
  s.rescue = null;
  s.enemies.push({
    mode: "warn",
    kind: "halo",
    x: 0,
    z: 0,
    t: 0.5,
    markX: 0,
    markZ: 0,
    hp: 2,
  });
  view.render(s);
  const scale = view.project(1, 0).x - view.project(0, 0).x;
  assert.deepEqual(bands, [
    [attacks.halo.radius * scale, attacks.halo.inner * scale],
  ]);
  assert.ok(pens.includes("#9df5ce"));
  s.enemies = [];
  s.lit = 5;
  s.train = 1;
  view.paint(tours.star);
  view.render(s);
  for (const color of [tours.star.body, tours.star.roof])
    assert.ok(fills.includes("#" + color.toString(16)));
});

test("portrait zoom keeps the keeper in view and returns to centered landscape after rotation", async () => {
  const { frameFor } = await import("../client/paper.js");
  for (const [w, h] of [
    [390, 844],
    [320, 568],
  ]) {
    const home = frameFor(w, h, 0);
    assert.ok(home.k >= w / 15);
    assert.equal(home.cx, w / 2);
    for (const x of [-8.65, 8.65]) {
      const { cx, k } = frameFor(w, h, x);
      assert.ok(cx + x * k >= 40 && cx + x * k <= w - 40);
    }
  }
  assert.deepEqual(frameFor(844, 390, 8), frameFor(844, 390, 0));
});
