import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../core/table.js";
import { boot, simulate } from "../core/physics.js";
await boot();
test("dotted range guide agrees with a free shot but stops short of predicting collisions", () => {
  assert.equal(typeof T.guide, "function");
  for (const p of [0.05, 0.15, 0.35, 0.5, 0.72, 0.8]) {
    const preview = T.guide(T.spawn(1), 0, 3, 0, p);
    const [end] = simulate(T.spawn(1), 0, { x: 0, y: -p }, 3).end;
    assert.ok(Math.abs(end[1] - preview.y) < 0.01);
    assert.equal(preview.blocked, false);
  }
  for (const [caps, i, a] of [
    [T.spawn(1), 3, 0],
    [[[1.14, 5.55]], 3, 0],
    [
      [
        [3.6, 6],
        [3.6, 4],
      ],
      3,
      0,
    ],
    [[[3.6, 8]], 6, 0],
  ]) {
    assert.equal(T.guide(caps, 0, i, a, 1).blocked, true);
  }
});

test("the first-contact marker distinguishes the boss from a blocking pearl and respects Burst", async () => {
  const { field } = await import("../core/sea.js");
  const sight = (skill) =>
    T.guide(T.spawn(1), 0, 10, 0, 0.86, field(T.TABLES[10], 2, skill));
  assert.equal(sight("plain").contact, "pearl");
  assert.equal(sight("burst").contact, "boss");
});
