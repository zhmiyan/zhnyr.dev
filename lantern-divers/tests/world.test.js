import test from "node:test";
import assert from "node:assert/strict";
import * as world from "../shared/world.js";
test("district has stable unique requests, ordered prerequisites and reachable bands", () => {
  assert.equal(typeof world.validate, "function", "district registry exists");
  const d = world.district;
  world.validate(d);
  assert.equal(d.requests.length, 3);
  assert.equal(new Set(d.requests.map((x) => x.id)).size, 3);
  assert.throws(() =>
    world.validate({ ...d, requests: [d.requests[0], d.requests[0]] }),
  );
});
test("swimming respects Y, solid wreck geometry and a normalized diagonal speed", () => {
  const d = world.district,
    p = [0, -1, 6];
  const u = world.swim(d, p, { f: 1, s: 1, v: -1, yaw: 0 }, 0.05);
  assert.ok(u[1] < p[1] && u[0] > p[0] && u[2] < p[2]);
  assert.ok(world.dist(u, p) <= world.SPEED * 0.05001);
  let q = [0, -6, -10];
  for (let i = 0; i < 90; i++)
    q = world.swim(d, q, { f: 0, s: 0, v: -1, yaw: 0 }, 0.05);
  assert.ok(q[1] > -9, "the keel stops a vertical shortcut");
  let a = [0, -11.7, -5];
  for (let i = 0; i < 16; i++)
    a = world.swim(d, a, { f: 1, s: 0, v: 0, yaw: 0 }, 0.05);
  assert.ok(a[2] < -8, "can swim in under the bow");
});
