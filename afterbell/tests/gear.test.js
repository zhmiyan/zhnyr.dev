import test from "node:test";
import assert from "node:assert/strict";
import { newShift, choose, tick } from "../game/shift.js";
test("a padded coat grants fresh hearts and does not leak into the next shift", () => {
  const s = newShift({ role: "courier" });
  s.phase = "choice";
  assert.ok(choose(s, "lining"));
  assert.equal(s.p.hp, 5);
  assert.equal(s.p.stats.maxHp, 5);
  assert.deepEqual(s.gear, ["lining"]);
  assert.equal(choose(s, "lining"), false);
  assert.equal(newShift({ role: "courier" }).p.hp, 3);
});
test("clockwork and lodestone modify the shared kit without changing the next shift", () => {
  const s = newShift(),
    normal = newShift();
  s.phase = "choice";
  assert.ok(choose(s, "clockwork"));
  tick(s, { skill: true });
  tick(normal, { skill: true });
  assert.ok(s.p.skillCool < normal.p.skillCool);
  const fresh = newShift();
  fresh.phase = "choice";
  assert.ok(choose(fresh, "magnet"));
  fresh.drops.push({ kind: "fare", value: 2, x: 2, z: fresh.p.z });
  tick(fresh);
  assert.equal(fresh.fares, 2);
  assert.equal(normal.p.stats.pickup, 0.95);
});
