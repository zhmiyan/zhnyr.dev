import test from "node:test";
import assert from "node:assert/strict";
import * as p from "../core/physics.js";
test("a straight café flick glides to a stop on the coaster, with a smooth replay and no mutation", async () => {
  assert.equal(typeof p.simulate, "function", "physics slice exists");
  await p.boot();
  const { spawn, score, sample } = await import("../core/table.js");
  const start = spawn(1),
    original = structuredClone(start),
    r = p.simulate(start, 0, { x: 0, y: -0.72 });
  assert.deepEqual(start, original);
  assert.deepEqual(r.frames[0], start.flat());
  assert.ok(score(r.end[0]) >= 1);
  assert.ok(r.duration > 350 && r.duration < 3200);
  assert.deepEqual(sample(r, 0), start);
  assert.deepEqual(sample(r, r.duration + 200), r.end);
  assert.ok(r.frames.length > 8);
});
