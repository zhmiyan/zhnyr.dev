import test from "node:test";
import assert from "node:assert/strict";
import { newShift, newCrew, tick, tickCrew, seatView } from "../game/shift.js";
import { hatch } from "../game/moths.js";
import { depart } from "../game/express.js";
import { guardian } from "../game/duel.js";
const run = (s, n) => {
  for (let i = 0; i < n; i++) tick(s);
};
const rig = (role) => {
  const s = newShift({ role });
  s.spawn = 100;
  s.p.z = 0;
  return s;
};
test("Sentry stays planted, shoots the nearest unmasked moth on a clock and awards its owner ordinary loot", () => {
  const s = rig("mica");
  assert.equal(s.p.role, "mica");
  const far = hatch(s, "velvet", 3.2, 0),
    near = hatch(s, "ink", 1.6, 0);
  tick(s, { skill: true, x: -1 });
  assert.equal(s.p.device.kind, "sentry");
  assert.equal(s.p.device.x, 0);
  assert.equal(near.hp, 0);
  assert.equal(s.swats, 1);
  assert.equal(s.drops.length, 1);
  assert.equal(far.hp, 2);
  assert.equal(s.p.skillCool, 10);
  s.phase = "shop";
  run(s, 160);
  assert.equal(far.hp, 2);
  s.phase = "play";
  s.p.x = -6;
  run(s, 40);
  assert.equal(far.hp, 2);
  run(s, 26);
  assert.equal(far.hp, 1);
  run(s, 260);
  assert.equal(s.p.device, undefined);
  assert.equal(s.swats, 2);
});
test("a sentry cannot break a mask or hit past the mid-fight lock", () => {
  const s = depart({ tour: "curtain", role: "mica" }),
    boss = guardian(s);
  s.p.x = boss.x;
  s.p.z = boss.z;
  tick(s, { skill: true });
  assert.ok(s.p.device);
  assert.equal(boss.hp, boss.maxHp);
  s.lit = 1;
  boss.masked = false;
  boss.hp = Math.floor(boss.maxHp / 2) + 1;
  s.p.device.next = 0;
  tick(s);
  assert.ok(boss.masked);
  run(s, 80);
  assert.equal(boss.hp, Math.floor(boss.maxHp / 2));
});
test("Double draws fresh attacks but never retargets a committed strike or a guardian", () => {
  const s = rig("echo");
  tick(s, { skill: true });
  assert.equal(s.p.device.kind, "double");
  s.p.x = 4;
  const spot = hatch(s, "spot", 2, 0),
    boss = hatch(s, "prima", 2, 0, true),
    old = hatch(s, "cinder", 2, 1);
  Object.assign(old, { mode: "warn", t: 0.9, markX: 5, markZ: 0 });
  tick(s);
  assert.equal(spot.markX, 0);
  assert.equal(boss.markX, 4);
  s.p.x = 5;
  run(s, 9);
  assert.equal(spot.markX, 0);
  assert.equal(boss.markX, 5);
  assert.equal(old.markX, 5);
});
test("device state belongs to the seat, expires while playing and never survives a knockout or disconnect", () => {
  const s = newCrew("mothline", [
    { slot: 1, role: "mica" },
    { slot: 3, role: "echo" },
    { slot: 4 },
  ]);
  s.spawn = 100;
  tickCrew(s, {
    1: { skill: true },
    3: { skill: true },
    4: { device: { kind: "sentry" } },
  });
  const v = seatView(s, 4);
  assert.ok(!v.p.device);
  assert.deepEqual(
    v.peers.map((a) => a.p.device.kind),
    ["sentry", "double"],
  );
  s.crew.shift();
  s.p = s.crew[0].p;
  s.p.hp = 0;
  const foe = hatch(s, "ink", 1.5, 3);
  tickCrew(s);
  assert.equal(s.p.device, undefined);
  assert.equal(foe.hp, 1);
});
