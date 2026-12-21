import test from "node:test";
import assert from "node:assert/strict";
import { SHOP, byId } from "../core/shop.js";
import { soloHunt } from "../core/solo.js";

function aim(id, aboveCenter = 0) {
  const p = byId(id);
  const v = [
    p.x - SHOP.spawn.x,
    p.base + p.h / 2 + aboveCenter - SHOP.eye,
    p.z - SHOP.spawn.z,
  ];
  return { type: "tag", dir: v.map((x) => x / Math.hypot(...v)) };
}

test("solo starts as hunter without a second connection and uses real shot geometry", () => {
  const tick = soloHunt(500, 1, () => 5); // B2
  const s = tick(500);
  assert.equal(s.phase, "hunt");
  assert.equal(s.role, "hunter");
  assert.equal(s.players, 1);
  assert.equal(s.seconds, 60);
  assert.equal(s.darts, 3);
  assert.equal(s.disguise, undefined);
  assert.equal(s.wobble, null);
  assert.equal(s.hint.zone, "Cold case");
  const win = tick(2345, aim("B2"));
  assert.equal(win.result, "found");
  assert.equal(win.reveal, "B2");
  assert.equal(win.elapsedMs, 1845);
  assert.deepEqual(tick(60500), win);
});

test("the cat peeks twice, jumps to another aisle before a shot and stops at closing", () => {
  const tick = soloHunt(0, 2, () => 0);
  assert.equal(tick(2999).wobble, null);
  assert.equal(tick(3000).wobble, "A1");
  assert.equal(tick(4500).wobble, null);
  assert.equal(tick(8000).wobble, "A1");
  assert.equal(tick(11999).hopIn, 1);
  const next = tick(12000, aim("A1"));
  assert.equal(next.phase, "hunt");
  assert.equal(next.darts, 2);
  assert.equal(next.hopIn, 12);
  assert.equal(next.hint.zone, "Cold case");
  assert.equal(next.wobble, null);
  assert.equal(tick(15000).wobble, "B1");
  const final = tick(51400); // catch up across a suspended tab
  assert.equal(final.hint.n, 5);
  assert.equal(final.wobble, "A1");
  assert.equal(final.hopIn, null);
  const late = tick(60000, aim("A1"));
  assert.equal(late.result, "survived");
  assert.equal(late.reveal, "A1");
});

test("tapping Miso's ears only works when they are visible", () => {
  const tick = soloHunt(0, 1, () => 5);
  const ears = aim("B2", byId("B2").h / 2 + 0.12);
  const miss = tick(1900, ears);
  assert.equal(miss.phase, "hunt");
  assert.equal(
    miss.darts,
    3,
    "a tap above the stock is free while the ears are hidden",
  );
  assert.equal(tick(3550, ears).result, "found");
});
