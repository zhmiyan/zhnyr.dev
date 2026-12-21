import test from "node:test";
import assert from "node:assert/strict";
import { soloHunt } from "../core/solo.js";
import { Room } from "../core/room.js";
import { SHOP } from "../core/shop.js";

const forward = { type: "move", yaw: 0, front: 1, side: 0 };
test("a paused hunt holds the clock, Miso, movement and shot state until explicitly resumed", () => {
  const tick = soloHunt(0, 1, () => 5);
  tick(3200, forward);
  const paused = tick(3300, { type: "pause" });
  assert.equal(paused.wobble, "B2");
  assert.deepEqual(tick(90000, { type: "pause" }), paused);
  assert.deepEqual(tick(93000, { type: "tag", dir: [0, 0, -1] }), paused);
  assert.deepEqual(tick(103300, { type: "resume" }), paused);
  assert.equal(tick(103500).position.z, paused.position.z, "no stale movement");
  assert.equal(tick(112000).hint.n, 2);
  tick(115000, { type: "pause" });
  tick(120000, { type: "resume" });
  assert.equal(tick(164999).seconds, 1);
  assert.equal(tick(165000).result, "survived");
});

test("sprint is bounded and identical for a solo hunter and an online hunter", () => {
  const online = (flag, side = 0) => {
    const r = new Room("test", "test");
    r.join("a", 0);
    r.join("b", 0);
    r.act("a", { type: "lock" }, 0);
    r.act("b", { ...forward, side, sprint: flag }, 0);
    r.step(100);
    return r.view("b", 100).position;
  };
  const run = online(true),
    walk = online(false),
    diagonal = online(true, 1);
  assert.ok(run.z < walk.z);
  assert.deepEqual(walk, online(100));
  assert.ok(
    Math.abs(Math.hypot(diagonal.x, diagonal.z - SHOP.spawn.z) - 0.51) < 1e-6,
  );
  const tick = soloHunt(0);
  tick(0, { ...forward, sprint: true });
  assert.deepEqual(run, tick(100).position);
  assert.equal(tick(2000).position.z, tick(2100).position.z);
});
