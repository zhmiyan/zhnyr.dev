import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tick,
  tickCrew,
  newShift,
  newCrew,
  choose,
  seatView,
} from "../game/shift.js";
import { lines } from "../game/station.js";
import { hurt } from "../game/combat.js";
import { equip } from "../game/loadout.js";
const cast = { skill: true };
const move = (p, q) => {
  p.x = q.x;
  p.z = q.z;
};
test("Return address costs one cast, lands on the original spot, cancels a dash and never draws a line of hits", () => {
  const s = newShift({ role: "wren" });
  equip(s, "comet");
  const p = s.p;
  tick(s, cast);
  assert.equal(p.role, "wren");
  assert.equal(p.skillCool, 12);
  assert.equal(p.anchor.until, s.clock + 8);
  const a = { ...p.anchor };
  p.x = -6;
  p.dash = 0.15;
  p.fx = 1;
  p.fz = 0;
  p.trail = [];
  s.note = true;
  tick(s, cast);
  assert.deepEqual([p.x, p.z], [a.x, a.z]);
  assert.equal(s.note, true);
  assert.ok(!p.anchor);
  assert.equal(p.dash, 0);
  assert.ok(p.skillCool > 11);
  assert.ok(s.events.includes("return"));
  tick(s, cast);
  assert.ok(!p.anchor);
});
test("the clock pauses in a kit, the skill expires on active time, and KO removes a mark", () => {
  const s = newShift({ role: "wren" });
  s.spawn = 1000;
  tick(s, cast);
  const a = { ...s.p.anchor };
  s.phase = "choice";
  for (let i = 0; i < 520; i++) tick(s);
  assert.deepEqual(s.p.anchor, a);
  choose(s, "ward");
  for (let i = 0; i < 480; i++) tick(s);
  s.p.x = 5;
  tick(s, cast);
  assert.equal(s.p.x, 5);
  assert.ok(!s.p.anchor);
  s.p.skillCool = 0;
  tick(s, cast);
  assert.ok(s.p.anchor);
  s.p.hp = 1;
  hurt(s, s.p);
  assert.ok(!s.p.anchor);
});

test("two marks are independent; a recall posts the real letter without triggering cast relics twice", () => {
  const s = newCrew("cloudpost", [
    { slot: 1, role: "wren" },
    { slot: 4, role: "wren" },
  ]);
  const [a, b] = s.crew;
  a.note = true;
  move(a.p, lines.cloudpost.route[0]);
  tickCrew(s);
  choose(s, "pennant");
  move(a.p, s.post.box);
  tickCrew(s, { 1: cast, 4: cast });
  assert.notEqual(a.p.anchor.x, b.p.anchor.x);
  assert.equal(a.p.haste, 1);
  move(a.p, s.post);
  tickCrew(s);
  assert.equal(s.post.slot, 1);
  tickCrew(s, { 1: { skill: true, x: 0, z: 0, anchor: { x: 0, z: 0 } } });
  assert.ok(a.p.haste < 1);
  assert.equal(s.post.sent, true);
  assert.equal(s.fares, 4);
  assert.equal(seatView(s, 4).post.sent, true);
  assert.ok(seatView(s, 4).p.anchor);
  assert.ok(!seatView(s, 1).p.anchor);
});
