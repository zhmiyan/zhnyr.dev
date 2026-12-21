import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
import { hurt } from "../game/combat.js";

test("a missed note is explained only to the carrier, briefly", () => {
  const s = newShift({ rule: "static" });
  s.note = true;
  s.enemies = [
    {
      id: 1,
      kind: "ink",
      mode: "lunge",
      t: 0.2,
      hp: 1,
      x: s.p.x,
      z: s.p.z,
      aimX: 0,
      aimZ: 1,
    },
  ];
  tick(s);
  assert.equal(s.p.droppedAt, s.clock);
  const time = s.p.hitAt;
  hurt(s, s.p);
  assert.equal(s.p.hitAt, time);
  const clean = newShift({ rule: "static" });
  hurt(clean, clean.p);
  assert.equal(clean.p.droppedAt, undefined);
});
