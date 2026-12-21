import test from "node:test";
import assert from "node:assert/strict";
import * as input from "../client/input.js";
import { district as d, swim, dist, SPEED } from "../shared/world.js";
const aimed = {
  forward: 1,
  side: 0,
  lift: 0,
  pitch: -Math.PI / 4,
  follow: true,
  fast: false,
};
const sample = (options = {}) => input.stroke({ ...aimed, ...options });
const magnitude = ({ f, s, v }) => Math.hypot(f, s, v);
test("look-to-swim takes W down, reverses on S and strafes horizontally", () => {
  const a = sample();
  assert.ok(a.v < 0 && Math.abs(a.v + a.f) < 1e-6);
  assert.ok(sample({ forward: -1 }).v > 0);
  assert.equal(sample({ forward: 0, side: 1 }).v, 0);
  assert.equal(sample({ follow: false }).v, 0);
  assert.equal(sample({ pitch: 0.01 }).v, 0);
});
test("manual depth always wins over looking the other way", () => {
  assert.ok(sample({ lift: 1 }).v > 0);
  assert.ok(sample({ lift: -1, pitch: 0.86 }).v < 0);
});
test("Shift reaches the server's swim limit, without faster diagonals or a digital-only stick", () => {
  const fast = sample({ fast: true });
  assert.ok(magnitude(sample()) < magnitude(fast));
  assert.ok(Math.abs(magnitude(fast) - 1) < 1e-6);
  for (const opt of [{ side: 1 }, { lift: 1 }, { lift: -1, side: 1 }]) {
    const u = sample(opt);
    assert.ok(Math.abs(magnitude(u) - magnitude(sample())) < 1e-6);
    assert.ok(
      dist(d.dock, swim(d, d.dock, { ...u, yaw: 0.2 }, 0.05)) <= SPEED * 0.05,
    );
  }
  assert.ok(
    Math.abs(magnitude(sample({ fast: true, forward: 0.46 })) - 0.46) < 1e-6,
  );
});
test("a thumb resting near the middle doesn't swim; there is a continuous range up to the rim", () => {
  assert.deepEqual(input.stickAxes(0.04, 0.02), [0, 0]);
  const [x, y] = input.stickAxes(0.33, 0.44);
  assert.ok(x > 0 && y > x && Math.hypot(x, y) < 0.6);
  assert.deepEqual(input.stickAxes(0, -2), [0, -1]);
});
