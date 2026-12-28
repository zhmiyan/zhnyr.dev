import assert from "node:assert/strict";
import test from "node:test";
import { newShift } from "../game/shift.js";
import { hatch } from "../game/moths.js";
import { threat } from "../client/signals.js";
function warn(s, kind, t, x = 0, z = 0) {
  const e = hatch(s, kind, x, z);
  Object.assign(e, { mode: "warn", markX: x, markZ: z, aimX: 1, aimZ: 0, t });
  return e;
}
test("show a warning only inside its actual danger zone and prefer the earliest hit", () => {
  const s = newShift();
  s.p.x = 0;
  s.p.z = 0;
  warn(s, "halo", 0.2);
  warn(s, "cinder", 0.12, 4);
  assert.equal(threat(s), null, "center is safe");
  s.p.x = 1.51;
  assert.equal(threat(s).kind, "halo");
  const c = warn(s, "cinder", 0.11, 2);
  assert.equal(threat(s).kind, "cinder");
  c.mode = "rest";
  assert.equal(threat(s).kind, "halo");
  s.p.x = -3.4;
  assert.equal(threat(s), null);
  s.p.x = -2;
  s.p.hp = 0;
  assert.equal(threat(s), null);
});

test("a rush covers its two end caps but not the infinite line; prioritize by impact, not windup", () => {
  const s = newShift();
  s.p.x = 5;
  s.p.z = 0.4;
  const rush = warn(s, "needle", 0.21);
  assert.equal(threat(s).action, "Sidestep");
  assert.ok(threat(s).seconds > 0.5);
  warn(s, "cinder", 0.4, 5);
  assert.equal(threat(s).kind, "cinder");
  s.enemies = [rush];
  s.p.z = 0.7;
  assert.equal(threat(s), null);
  s.p.x = -1;
  s.p.z = 0;
  assert.equal(threat(s), null);
  s.p.x = 6.2;
  assert.ok(threat(s));
  s.p.x = 7;
  assert.equal(threat(s), null);
  rush.mode = "lunge";
  rush.t = 0.15;
  s.p.x = 1;
  assert.equal(threat(s).action, "Sidestep");
  s.p.x = 4;
  assert.equal(threat(s), null);
});

test("moving light follows, locked light calls a dodge, halos suggest the nearest safe side", () => {
  const s = newShift();
  const e = warn(s, "spot", 1, 0, s.p.z);
  e.track = 0;
  assert.ok(threat(s).tracking);
  e.t = 0.5;
  assert.equal(threat(s).action, "Step out");
  assert.equal(threat(s).label, "Locked");
  Object.assign(e, { kind: "halo", markZ: 1.6 });
  assert.equal(threat(s).action, "Step inside");
  e.markZ = 0.1;
  assert.equal(threat(s).action, "Step out");
  s.phase = "boarding";
  assert.equal(threat(s), null);
});

test("dash and skill have independent readiness, with a nonzero tenth until actually ready", async () => {
  const { charge } = await import("../client/signals.js");
  assert.deepEqual(charge(0, 1.1), { text: "Ready", fill: 1 });
  assert.equal(charge(0.004, 6).text, "0.1s");
  assert.equal(charge(0.45, 0.9).fill, 0.5);
  assert.equal(charge(6, 4).fill, 0);
});
