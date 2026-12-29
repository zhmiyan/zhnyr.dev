import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, tickCrew, newCrew, choose } from "../game/shift.js";
import { upgrades, equip } from "../game/loadout.js";
import { depart, onward } from "../game/express.js";
import { buy } from "../game/fares.js";
import { hit, swat } from "../game/combat.js";
import { hatch } from "../game/moths.js";
import { lines } from "../game/station.js";
const assemble = (...ids) => {
  const s = newShift();
  for (const id of ids) assert.ok(equip(s, id), id);
  s.spawn = 200;
  return s;
};
const catchNote = (s) => {
  s.rings = [{ x: s.p.x, z: s.p.z - 0.2, r: 0.18, spent: false }];
  tick(s, { dash: true });
  assert.ok(s.note);
};
test("four new Gizmos and six pairs activate once in either order, not on pinning or before purchase", async () => {
  assert.equal(Object.keys(upgrades).length, 24);
  const { pairs, activePairs } = await import("../game/workshop.js");
  assert.equal(Object.keys(pairs).length, 6);
  for (const [key, r] of Object.entries(pairs)) {
    for (const [a, b] of [r.items, [...r.items].reverse()]) {
      const s = newCrew("pier", [{ slot: 2 }, { slot: 4, role: "echo" }]);
      s.phase = "choice";
      choose(s, a);
      assert.deepEqual(activePairs(s.gear), []);
      s.phase = "shop";
      s.fares = upgrades[b].price - 1;
      assert.ok(!buy(s, b));
      assert.ok(s.crew.every((v) => !v.p.stats[key]));
      s.fares++;
      assert.ok(buy(s, b));
      assert.equal(s.fares, 0);
      assert.ok(!equip(s, b));
      assert.deepEqual(activePairs(s.gear), [key]);
      assert.ok(s.crew.every((v) => v.p.stats[key] === true));
    }
  }
});
test("Slipstream refunds dash on catch; Overclock turns a one-second refund into three", () => {
  const s = assemble("stride", "buckle", "clockwork", "coil");
  s.p.skillCool = 7;
  catchNote(s);
  assert.equal(s.p.cool, 0);
  assert.ok(Math.abs(s.p.skillCool - (4 - 1 / 60)) < 1e-7);
  const base = assemble("coil", "buckle");
  base.p.skillCool = 7;
  catchNote(base);
  assert.ok(base.p.cool > 0);
  assert.ok(Math.abs(base.p.skillCool - (6 - 1 / 60)) < 1e-7);
  const was = base.p.cool;
  tick(base);
  assert.ok(Math.abs(base.p.cool - (was - 1.5 / 60)) < 1e-7);
});
test("Warm Milk heals the catcher only once per bell and not beyond max HP", () => {
  const s = assemble("lining", "milk");
  s.p.hp = 2;
  catchNote(s);
  assert.equal(s.p.hp, 3);
  s.note = false;
  s.p.cool = 0;
  catchNote(s);
  assert.equal(s.p.hp, 3);
  s.lit++;
  s.note = false;
  s.p.cool = 0;
  catchNote(s);
  assert.equal(s.p.hp, 4);
});
test("Green Light shares a three second sprint and refreshed dash with both crew keepers on ringing", () => {
  const s = newCrew("mothline", [{ slot: 1 }, { slot: 2 }]);
  equip(s, "starter");
  equip(s, "boots");
  for (const a of s.crew) a.p.cool = 0.7;
  const a = s.crew[0];
  a.note = true;
  const { x, z } = lines.mothline.route[0];
  Object.assign(a.p, { x, z });
  tickCrew(s);
  assert.equal(s.phase, "choice");
  assert.ok(s.crew.every((a) => a.p.haste === 3 && a.p.cool === 0));
});
test("Gyro winds the fork on dash; Orbit allows a rear hit and Night Watch shields the keeper on a kill", () => {
  const s = assemble("gyro", "sweep", "owl", "alarm");
  s.p.rest = 0.9;
  tick(s, { dash: true });
  assert.equal(s.p.rest, 0);
  s.p.dash = 0;
  const p = s.p;
  p.sx = 1;
  p.sz = 0;
  p.swing = 0.24;
  const e = hatch(s, "ink", p.x - 3, p.z);
  swat(s, false, 0.05);
  assert.equal(e.hp, 0);
  assert.equal(p.guard, 0.75);
  assert.equal(s.swats, 1);
});
test("rebuild gear bonuses, never a previous sentry or a spent catch on a connection", () => {
  const s = depart({ overtime: true, role: "mica" });
  equip(s, "milk");
  equip(s, "lining");
  s.p.hp = 1;
  tick(s, { skill: true });
  catchNote(s);
  assert.equal(s.p.hp, 2);
  s.phase = "won";
  s.run.offers = [
    { line: "pier", key: "cruise", rule: "standard", seconds: 30, bonus: 0 },
    { line: "grove", key: "dare" },
  ];
  const b = onward(s, "cruise");
  assert.ok(b.p.stats.warm);
  assert.ok(!b.p.device);
  b.p.hp = 1;
  catchNote(b);
  assert.equal(b.p.hp, 2);
});

test("the packer rejects unknown parts, self-pairs or two recipes using one part", async () => {
  const { validate } = await import("../scripts/validate.mjs");
  const r = (items) => ({ name: "Orbit", detail: "Example", items });
  for (const blueprints of [
    { orbit: r(["gyro", "missing"]) },
    { orbit: r(["gyro", "gyro"]) },
    { orbit: r(["sweep", "gyro"]), more: r(["gyro", "stride"]) },
  ])
    assert.throws(() => validate({ blueprints }), /pair/);
});
