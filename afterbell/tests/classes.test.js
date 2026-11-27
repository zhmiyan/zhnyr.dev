import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick } from "../game/shift.js";
test("courier travels further than bellguard, who carries more hearts and swings further", () => {
  const a = newShift({ role: "courier" }),
    b = newShift({ role: "bellguard" });
  for (let j = 0; j < 20; j++) {
    tick(a, { x: 1 });
    tick(b, { x: 1 });
  }
  assert.ok(a.p.x > b.p.x);
  assert.ok(b.p.hp > a.p.hp);
  assert.ok(b.p.stats.reach > a.p.stats.reach);
  assert.equal(newShift({ role: "constructor" }).p.role, "keeper");
});
