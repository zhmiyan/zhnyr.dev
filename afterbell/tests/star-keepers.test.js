import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, newCrew, tickCrew, choose } from "../game/shift.js";
import { upgrades } from "../game/loadout.js";
import { buy } from "../game/fares.js";
import { depart, onward } from "../game/express.js";

function pick(s, id) {
  s.phase = "choice";
  assert.ok(choose(s, id), `pick ${id}`);
  assert.equal(upgrades[id].shelf, "relics");
}

// Cast well away from the station clock; this wave must use Lumi's position.
test("Lumi calls one real wave; only dashing through it pays a catch", () => {
  const s = newShift({ role: "lumi" });
  s.p.x = 6;
  tick(s, { skill: true });
  assert.equal(s.rings.length, 1);
  const [wave] = s.rings;
  assert.equal(wave.x, s.p.x);
  assert.equal(wave.z, s.p.z);
  assert.equal(wave.spent, false);
  assert.ok(s.p.skillCool >= 8);
  assert.deepEqual(
    [s.note, s.caught, s.score, s.chain, s.fares],
    [false, 0, 0, 0, 0],
  );
  tick(s, { skill: true, dash: true });
  assert.equal(s.rings.length, 1);
  assert.equal(wave.spent, true);
  assert.deepEqual(
    [s.note, s.caught, s.score, s.chain, s.fares],
    [true, 1, 100, 1, 0],
  );
});

test("Rook reels in real loot once and shoves nearby ordinary moths, not a guardian", () => {
  const s = newCrew("pier", [
    { slot: 1, role: "lumi" },
    { slot: 2, role: "rook" },
  ]);
  const p = s.crew[1].p;
  p.hp--;
  s.drops = [
    { x: 4, z: p.z, kind: "fare", value: 2 },
    { x: 3, z: p.z, kind: "repair", value: 1 },
    { x: 8, z: p.z, kind: "fare", value: 4 },
  ];
  const near = { x: 3, z: p.z, kind: "needle", mode: "warn", hp: 1, t: 0.4 };
  const far = { ...near, x: 7 };
  const boss = { ...near, boss: true, kind: "regent", hp: 5 };
  s.enemies = [near, far, boss];
  tickCrew(s, { 2: { skill: true } });
  assert.equal(s.fares, 2);
  assert.equal(p.hp, p.stats.maxHp);
  assert.deepEqual(
    s.drops.map((d) => d.x),
    [8],
  );
  assert.ok(near.x > 3 && near.mode === "rest" && near.hp === 1);
  assert.deepEqual(
    [boss.x, boss.mode, far.x, far.mode],
    [3, "warn", 7, "warn"],
  );
  const cooldown = p.skillCool;
  tickCrew(s, { 2: { skill: true } });
  assert.ok(p.skillCool > 0 && p.skillCool < cooldown);
  assert.deepEqual([s.fares, s.swats, s.score, s.chain], [2, 0, 0, 0]);
});

test("Tailwind pennant sends a short sprint to nearby standing crew on a successful cast", () => {
  const s = newCrew(
    "mothline",
    [1, 2, 3, 4].map((slot) => ({ slot })),
  );
  const [caster, near, far, down] = s.crew.map((a) => a.p);
  far.x = 6;
  down.hp = 0;
  pick(s, "pennant");
  tickCrew(s, { 1: { skill: true } });
  assert.ok(caster.haste > 0.9 && near.haste > 0.9);
  assert.deepEqual([far.haste, down.haste], [0, 0]);
  for (let i = 0; i < 61; i++) tickCrew(s, { 1: { skill: true } });
  assert.equal(caster.haste, 0);
  assert.equal(near.haste, 0);
  assert.equal(s.score, 0);
});

test("Alarm spring cuts the cooldown only on a last-heart cast, even if Mend heals you", () => {
  for (const hp of [1, 2]) {
    const s = newShift({ role: "pip" });
    pick(s, "alarm");
    s.p.hp = hp;
    tick(s, { skill: true });
    assert.equal(s.p.hp, hp + 1);
    assert.equal(s.p.skillCool, hp === 1 ? 9 * 0.75 : 9);
    assert.equal(s.score, 0);
  }
});

test("Duelist mitt trades reach for footwork and swing speed once per seat, including onward", () => {
  const seats = [
    { slot: 1, role: "rook" },
    { slot: 2, role: "lumi" },
  ];
  const s = depart({ tour: "milk", seats });
  s.phase = "shop";
  s.fares = 6;
  assert.ok(buy(s, "mitt"));
  assert.equal(upgrades.mitt.shelf, "relics");
  assert.equal(buy(s, "mitt"), false);
  assert.equal(s.fares, 3);
  s.phase = "won";
  const next = onward(s);
  for (const [i, { p }] of s.crew.entries()) {
    const base = newShift(seats[i]).p.stats;
    assert.equal(p.stats.reach, base.reach - 0.35);
    assert.equal(p.stats.speed, base.speed * 1.1);
    assert.equal(p.stats.recovery, base.recovery * 0.85);
    assert.deepEqual(next.crew[i].p.stats, p.stats);
  }
});

test("Brake lantern shields a cast during dash recovery, preserving longer shields", () => {
  for (const [cool, guard, expected] of [
    [0, 0, 0],
    [0.5, 0, 1],
    [0.5, 2, 2],
  ]) {
    const s = newShift({ role: "courier" });
    pick(s, "brake");
    Object.assign(s.p, { cool, guard });
    tick(s, { skill: true });
    assert.equal(s.p.cool, 0, "Express still refills the dash");
    assert.equal(s.p.guard, Math.max(0, expected - 1 / 60));
    assert.deepEqual([s.score, s.fares], [0, 0]);
  }
});
