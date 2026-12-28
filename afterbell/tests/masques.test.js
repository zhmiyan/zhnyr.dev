import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, newCrew, tickCrew } from "../game/shift.js";
import { hit, hurt } from "../game/combat.js";
import { hatch } from "../game/moths.js";
import { upgrades, equip } from "../game/loadout.js";
import { depart, onward } from "../game/express.js";

function flare(s, kind = "cinder", x = 0, z = 3.3) {
  const e = hatch(s, kind, 3, 2.1);
  Object.assign(e, { mode: "warn", t: 0.01, markX: x, markZ: z });
  return e;
}
test("Riposte blocks the next blow, counters twice and leaves a carried note intact on Static", () => {
  const s = newShift({ role: "vesper", rule: "static" });
  s.note = true;
  const target = flare(s);
  target.hp = 2;
  tick(s, { skill: true });
  assert.equal(s.p.role, "vesper");
  assert.equal(target.hp, 0);
  assert.equal(s.note, true);
  assert.equal(s.p.riposte, 0);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.hits, 0);
  assert.ok(s.events.includes("counter"));
  assert.equal(s.swats, 1);
  assert.equal(s.drops.length, 1);
  s.p.guard = 0;
  flare(s);
  tick(s, { skill: true });
  assert.equal(s.hits, 1);
  assert.equal(s.note, false);
});
test("a missed parry expires; another seat is not shielded", () => {
  const s = newCrew("mothline", [{ slot: 1, role: "vesper" }, { slot: 2 }]);
  const a = s.p,
    b = s.crew[1].p;
  tickCrew(s, { 1: { skill: true } });
  assert.ok(a.riposte > 1);
  for (let i = 0; i < 100; i++) tickCrew(s);
  assert.equal(a.riposte, 0);
  flare(s);
  tickCrew(s);
  assert.equal(s.hits, 2);
  assert.equal(b.hp, 3);
});

test("a reflected blast cannot cut through a new mask or score another knockout", () => {
  const s = depart({ tour: "curtain", role: "vesper" }),
    boss = s.enemies[0];
  s.lit = 1;
  boss.masked = false;
  boss.hp = 3;
  s.p.riposte = 1;
  hurt(s, s.p, boss);
  assert.equal(boss.hp, 2);
  assert.ok(boss.masked);
  assert.equal(s.hits, 0);
  s.lit = 2;
  boss.masked = false;
  boss.hp = 1;
  s.p.guard = 0;
  Object.assign(boss, { mode: "warn", markX: 0, markZ: s.p.z, t: 0.001 });
  tick(s, { skill: true });
  assert.equal(s.phase, "boarding");
  assert.equal(s.swats, 1);
  assert.equal(s.events.filter((e) => e === "guardian").length, 1);
});
test("Fox mask rewards catching a real wave with speed and fades normally", () => {
  const s = newShift();
  assert.ok(equip(s, "fox"));
  s.rings = [{ x: 0, z: 0, r: 3.1, spent: false }];
  tick(s, { dash: true });
  assert.ok(s.note);
  assert.equal(s.p.haste, 1.5);
  for (let i = 0; i < 95; i++) tick(s);
  assert.equal(s.p.haste, 0);
});

test("Owl mask credits only the keeper who finished the moth and never drives cooldown negative", () => {
  const s = newCrew("mothline", [{ slot: 1 }, { slot: 2 }]);
  assert.ok(equip(s, "owl"));
  const p = s.crew[1].p;
  p.skillCool = 3;
  s.p.skillCool = 2;
  const e = hatch(s, "velvet", 2, 3);
  hit(s, e, p);
  assert.equal(p.skillCool, 3);
  hit(s, e, p);
  hit(s, e, p);
  assert.equal(p.skillCool, 1);
  assert.equal(s.p.skillCool, 2);
  hit(s, hatch(s, "ink", 2, 3), p);
  assert.equal(p.skillCool, 0);
});

test("Hare keeps a live chain once per keeper per stop, but the hit still counts", () => {
  const s = depart({ tour: "milk" });
  assert.ok(equip(s, "hare"));
  hurt(s, s.p);
  assert.equal(s.p.hare, true);
  s.p.guard = 0;
  s.chain = 5;
  s.chainLeft = 6;
  hurt(s, s.p);
  assert.equal(s.hits, 2);
  assert.equal(s.chain, 5);
  assert.equal(s.p.hare, false);
  s.p.guard = 0;
  hurt(s, s.p);
  assert.equal(s.chain, 0);
  assert.equal(equip(s, "hare"), false);
  s.phase = "won";
  assert.equal(onward(s).p.hare, true);
});

test("Tiger doubles a fork swing only on a full-health foe, including bosses; masks still block", () => {
  const s = depart({ tour: "curtain" });
  const b = s.enemies[0];
  assert.ok(equip(s, "tiger"));
  const strike = () => {
    s.p.rest = 0;
    Object.assign(s.p, { x: b.x, z: b.z + 0.3 });
    for (let n = 0; n < 8; n++) tick(s, { swing: true });
  };
  strike();
  assert.equal(b.hp, 5);
  s.lit = 1;
  b.masked = false;
  strike();
  assert.equal(b.hp, 3);
  strike();
  assert.equal(b.hp, 2);
  assert.equal(b.masked, true);
  assert.deepEqual(
    Object.keys(upgrades).filter((k) => upgrades[k].shelf === "masks"),
    ["fox", "owl", "hare", "tiger"],
  );
});
