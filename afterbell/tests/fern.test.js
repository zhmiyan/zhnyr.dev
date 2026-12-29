import test from "node:test";
import assert from "node:assert/strict";
import { tick, newShift, newCrew, seatView, tickCrew } from "../game/shift.js";
import { skillFor } from "../game/skills.js";
import { species, attackFor } from "../game/bestiary.js";
const step = 1 / 60;
test("Fern plants Foxfire on the platform, not on her next position; dash recharge is triple in the light", () => {
  const s = newShift({ role: "fern" }),
    p = s.p;
  assert.equal(p.role, "fern");
  assert.equal(skillFor(p.role).name, "Foxfire");
  s.spawn = 100;
  p.cool = 1;
  tick(s, { skill: true, x: 1 });
  assert.equal(p.fire.x, 0);
  assert.ok(p.x > 0);
  assert.ok(Math.abs(p.cool - 0.95) < 1e-8);
  assert.equal(p.haste, 1.5);
  assert.equal(p.skillCool, 10);
  const lamp = { ...p.fire };
  p.x = 7;
  tick(s, { skill: true });
  assert.deepEqual(p.fire, lamp);
  assert.ok(Math.abs(p.cool - (0.95 - step)) < 1e-8);
  s.phase = "shop";
  const clock = s.clock;
  tick(s);
  assert.equal(s.clock, clock);
  s.phase = "play";
  for (let i = 0; i < 300; i++) tick(s);
  assert.equal(p.fire, undefined);
  assert.equal(p.haste, 0);
});
test("overlapping fires affect teammates once, in either seat order, and a downed keeper cannot maintain a fire", () => {
  const s = newCrew("lilypond", [
    { slot: 1 },
    { slot: 2, role: "fern" },
    { slot: 4, role: "fern" },
  ]);
  const [friend, a, b] = s.crew.map((v) => v.p);
  friend.cool = 1;
  tickCrew(s, { 2: { skill: true }, 4: { skill: true } });
  assert.ok(Math.abs(friend.cool - 0.95) < 1e-8);
  assert.equal(friend.haste, 1.5);
  assert.equal(seatView(s, 1).peers.filter((v) => v.p.fire).length, 2);
  a.hp = 0;
  b.hp = 0;
  tickCrew(s);
  assert.ok(!a.fire && !b.fire);
  assert.ok(friend.haste < 1.5);
});
test("the glowmoth fills in its safe middle on the next attack; Monarch follows a hollow ring with tracking and a rush", () => {
  assert.deepEqual(species.monarch.pattern, ["halo", "spotlight", "rush"]);
  assert.ok(attackFor({ kind: "glow", turn: 0 }).inner);
  assert.equal(attackFor({ kind: "glow", turn: 1 }).inner, undefined);
});
