import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
test("a shooed moth drops a fare at its position, not directly in the purse; walking over it collects once", () => {
  const s = newShift();
  s.enemies = [
    {
      id: 3,
      x: 1.75,
      z: s.p.z,
      kind: "ink",
      hp: 1,
      t: 2,
      mode: "rest",
      aimX: 1,
      aimZ: 0,
    },
  ];
  tick(s, { swing: true });
  for (let n = 0; n < 15; n++) tick(s, {});
  assert.equal(s.drops?.length, 1);
  assert.equal(s.fares, 0);
  for (let n = 0; n < 23; n++) tick(s, { x: 1 });
  assert.equal(s.drops.length, 0);
  assert.equal(s.fares, 1);
  tick(s, {});
  assert.equal(s.fares, 1);
});
