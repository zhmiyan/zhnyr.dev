import { test } from "node:test";
import assert from "node:assert/strict";
import { newCrew, tickCrew } from "../game/shift.js";
import { attacks, warning } from "../game/bestiary.js";
function cast() {
  const s = newCrew("theatre", [{ slot: 2 }, { slot: 4 }]);
  s.spawn = 50;
  const e = { kind: "spot", mode: "drift", id: 12, x: -1, z: 0, hp: 2, t: 0 };
  s.enemies = [e];
  tickCrew(s);
  return [s, e, ...s.crew.map((a) => a.p)];
}
test("spotlight follows its original target, then locks on the floor for an honest dodge", () => {
  const [s, e, a, b] = cast();
  assert.equal(e.mode, "warn");
  assert.equal(warning(e).tracking, true);
  a.x = -3;
  b.x = -1;
  b.z = 0;
  tickCrew(s);
  assert.equal(warning(e).x, a.x);
  while (e.t > attacks.spotlight.lock) tickCrew(s);
  assert.equal(warning(e).tracking, false);
  b.x = a.x;
  b.z = a.z;
  a.x = 4;
  tickCrew(s);
  assert.equal(warning(e).x, -3);
  while (e.mode === "warn") tickCrew(s);
  assert.deepEqual([a.hp, b.hp], [4, 3]);
});
test("a departing target leaves the last spot in place instead of passing it to another seat", () => {
  const [s, e, a, b] = cast();
  s.crew.shift();
  b.x = 4;
  tickCrew(s);
  assert.equal(warning(e).x, a.x);
  assert.equal(warning(e).tracking, false);
});

test("3D spotlight changes color on lock and the shared theatre print has rose inlays", async () => {
  const { makeMoth } = await import("../client/models.js"),
    { drawMoth } = await import("../client/moths.js");
  const [s, e] = cast(),
    model = makeMoth();
  drawMoth(model, e, 1, true);
  assert.equal(model.target.material.color.getHex(), 0xff86cf);
  e.t = 0.3;
  drawMoth(model, e, 1, true);
  assert.equal(model.target.material.color.getHex(), 0xff7155);
  const { drawSkyTiles } = await import("../client/paper.js");
  const fills = [];
  const g = new Proxy(
    {
      fill() {
        fills.push(this.fillStyle);
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  drawSkyTiles(g, "theatre");
  assert.ok(fills.includes("#a56172"));
});
