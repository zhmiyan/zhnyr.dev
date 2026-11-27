import test from "node:test";
import assert from "node:assert/strict";
import * as engine from "../game/shift.js";
import { buy, leaveShop } from "../game/fares.js";
import { stationFor, gate } from "../game/station.js";
test("two separate keepers share deliveries, gear, currency and only board together", () => {
  assert.equal(typeof engine.newCrew, "function");
  const s = engine.newCrew("exchange", [
    { slot: 1, role: "courier" },
    { slot: 2, role: "bellguard" },
  ]);
  const [a, b] = s.crew;
  const prev = a.p.x;
  engine.tickCrew(s, { 2: { x: 1 } });
  assert.equal(a.p.x, prev);
  assert.ok(b.p.x > 0);
  for (const [i, d] of stationFor(s.line).route.entries()) {
    const v = i % 2 ? b : a;
    v.note = true;
    Object.assign(v.p, { x: d.x, z: d.z });
    engine.tickCrew(s, {});
    assert.equal(s.lit, i + 1);
    assert.equal(v.note, false);
    if (i === 0) {
      assert.ok(engine.choose(s, "lining"));
      assert.equal(a.p.stats.maxHp, 5);
      assert.equal(b.p.stats.maxHp, 8);
    }
    if (i === 1) {
      assert.ok(buy(s, "stride"));
      assert.equal(s.fares, 0);
      assert.ok(leaveShop(s));
    }
  }
  s.train = 1;
  Object.assign(a.p, gate);
  engine.tickCrew(s, {});
  assert.equal(s.phase, "boarding");
  Object.assign(b.p, gate);
  engine.tickCrew(s, {});
  assert.equal(s.phase, "won");
});
test("a downed keeper revives only with a live teammate nearby; a full wipe ends the shift", () => {
  const s = engine.newCrew("mothline", [{ slot: 1 }, { slot: 2 }]);
  s.crew[0].p.hp = 0;
  s.crew[1].p.x = 7;
  for (let i = 0; i < 62; i++) engine.tickCrew(s, {});
  assert.equal(s.crew[0].p.hp, 0);
  Object.assign(s.crew[1].p, { x: s.crew[0].p.x, z: s.crew[0].p.z });
  for (let i = 0; i < 65; i++) engine.tickCrew(s, {});
  assert.ok(s.crew[0].p.hp > 0);
  s.crew.forEach((a) => (a.p.hp = 0));
  engine.tickCrew(s, {});
  assert.equal(s.phase, "lost");
});
