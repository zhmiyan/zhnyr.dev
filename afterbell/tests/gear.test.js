import test from "node:test";
import assert from "node:assert/strict";
import { newShift, choose } from "../game/shift.js";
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
