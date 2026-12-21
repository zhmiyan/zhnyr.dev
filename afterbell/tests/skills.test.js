import test from "node:test";
import assert from "node:assert/strict";
import {
  newShift,
  newCrew,
  tick,
  tickCrew,
  seatView,
  choose,
} from "../game/shift.js";
import { classes } from "../game/loadout.js";

test("Keeper’s Peal hits nearby moths once, ignores the far one and cools only in play", () => {
  const s = newShift();
  s.spawn = 100; // Isolate the three targets for the full cooldown.
  s.enemies = [1, 2, 6].map((x, i) => ({
    id: 10 + i,
    kind: "ink",
    hp: 1,
    x,
    z: s.p.z,
    t: 10,
    mode: "rest",
  }));
  tick(s, { skill: true });
  assert.equal(s.swats, 2);
  assert.equal(s.enemies.length, 1);
  assert.ok(s.p.skillCool > 1);
  const left = s.p.skillCool;
  s.phase = "choice";
  tick(s, { skill: true });
  assert.equal(s.p.skillCool, left);
  choose(s, "stride");
  s.enemies[0].x = 1;
  tick(s, { skill: true });
  assert.equal(s.swats, 2);
  for (let i = 0; i < Math.ceil(left * 60); i++) tick(s);
  tick(s, { skill: true });
  assert.equal(s.swats, 3);
  assert.equal(newShift().p.skillCool, 0);
});
test("Courier refreshes dash and sprints for a limited time; Bellguard shields nearby standing players only", () => {
  const s = newCrew("exchange", [
    { slot: 1, role: "courier" },
    { slot: 2, role: "bellguard" },
    { slot: 3, role: "keeper" },
  ]);
  const [runner, guard, far] = s.crew.map((a) => a.p);
  far.x = 8;
  runner.cool = 1;
  const before = runner.x;
  tickCrew(s, { 1: { x: 1, skill: true }, 2: { skill: true } });
  assert.equal(runner.cool, 0);
  assert.ok(runner.x - before > runner.stats.speed / 60);
  assert.ok(runner.guard > 1 && guard.guard > 1);
  assert.equal(far.guard, 0);
  assert.equal(far.skillCool, 0);
  assert.equal(seatView(s, 3).peers[0].p.skillCool, runner.skillCool);
  for (let i = 0; i < 200; i++) tickCrew(s);
  assert.equal(runner.haste, 0);
  assert.equal(runner.guard, 0);
});

test("Pip mends one heart without reviving or overhealing; Nox cancels a windup and pins the swarm", () => {
  const s = newCrew("pier", [
    { slot: 1, role: "pip" },
    { slot: 2, role: "nox" },
    { slot: 3, role: "keeper" },
  ]);
  const [pip, nox, down] = s.crew.map((a) => a.p);
  assert.equal(pip.role, "pip");
  assert.equal(nox.role, "nox");
  down.hp = 0;
  pip.hp -= 2;
  s.enemies = [
    {
      id: 20,
      x: 1,
      z: 3,
      kind: "needle",
      mode: "warn",
      t: 0.01,
      hp: 1,
      aimX: 0,
      aimZ: 1,
    },
  ];
  tickCrew(s, { 1: { skill: true }, 2: { skill: true }, 3: { skill: true } });
  assert.equal(down.hp, 0);
  assert.equal(down.skillCool, 0);
  assert.equal(pip.hp, pip.stats.maxHp - 1);
  assert.equal(nox.hp, nox.stats.maxHp);
  assert.equal(s.enemies[0].mode, "rest");
  assert.ok(s.enemies[0].t > 2);
  assert.equal(
    new Set(Object.values(classes).map((c) => c.skill)).size,
    Object.keys(classes).length,
  );
});
