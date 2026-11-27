import test from "node:test";
import assert from "node:assert/strict";
import { newShift, tick, choose } from "../game/shift.js";
import { leaveShop } from "../game/fares.js";
import { route, emitter, gate } from "../game/station.js";
const dt = 1 / 60;
function advance(s, n, i = {}) {
  for (let k = 0; k < n; k++) tick(s, i, dt);
}
function nextToWave(s) {
  s.rings = [
    {
      id: ++s.serial,
      r: Math.hypot(s.p.x - emitter.x, s.p.z - emitter.z),
      spent: false,
    },
  ];
}
test("a wave is harmless on foot; one dash banks only one note until it is delivered", () => {
  const s = newShift();
  nextToWave(s);
  advance(s, 1);
  assert.equal(s.p.hp, 4);
  assert.equal(s.note, false);
  advance(s, 1, { dash: true });
  assert.equal(s.note, true);
  advance(s, 40);
  nextToWave(s);
  advance(s, 1, { dash: true });
  assert.equal(s.caught, 1);
});
test("three deliveries in route order open the tram, not an endless kill counter", () => {
  const s = newShift();
  s.note = true;
  Object.assign(s.p, { x: route[2].x, z: route[2].z });
  advance(s, 1);
  assert.equal(s.lit, 0);
  for (let n = 0; n < route.length; n++) {
    s.note = true;
    Object.assign(s.p, { x: route[n].x, z: route[n].z });
    advance(s, 1);
    assert.equal(s.lit, n + 1);
    assert.equal(s.note, false);
    if (n === 1) {
      assert.equal(s.phase, "shop");
      assert.ok(leaveShop(s));
    }
    if (n === 0) {
      assert.equal(s.phase, "choice");
      const t = s.clock;
      advance(s, 150);
      assert.equal(s.clock, t);
      assert.equal(choose(s, "typo"), false);
      assert.equal(choose(s, "stride"), true);
      assert.equal(choose(s, "sweep"), false);
    }
  }
  assert.equal(s.phase, "boarding");
  advance(s, 100);
  assert.notEqual(s.phase, "won");
  Object.assign(s.p, { x: gate.x, z: gate.z });
  advance(s, 1);
  assert.equal(s.phase, "won");
  assert.equal(s.swats, 0);
});
test("a swat has a wind-up, removes close moths on the beat, and does not hit a distant one", () => {
  const s = newShift();
  const bug = (n, x) => ({
    id: n,
    x,
    z: s.p.z,
    mode: "rest",
    t: 1,
    hp: 1,
    kind: "ink",
    aimX: 0,
    aimZ: 1,
  });
  s.enemies = [bug(5, 1.05), bug(6, 5)];
  advance(s, 1, { swing: true });
  assert.equal(s.swats, 0);
  advance(s, 12);
  assert.equal(s.swats, 1);
  assert.deepEqual(
    s.enemies.map((e) => e.id),
    [6],
  );
});
test("a warned moth can be dodged, an unguarded hit costs one heart, and a new shift resets the kit", () => {
  const s = newShift();
  function aimed() {
    return [
      {
        id: 55,
        x: s.p.x,
        z: s.p.z - 0.1,
        aimX: 0,
        aimZ: 1,
        mode: "lunge",
        kind: "ink",
        t: 0.22,
        hp: 1,
      },
    ];
  }
  s.enemies = aimed();
  advance(s, 2, { dash: true });
  assert.equal(s.p.hp, 4);
  advance(s, 28);
  s.enemies = aimed();
  advance(s, 3);
  assert.equal(s.p.hp, 3);
  s.p.hp = 1;
  s.p.guard = 0;
  s.enemies = aimed();
  advance(s, 1);
  assert.equal(s.phase, "lost");
  assert.equal(newShift().p.hp, 4);
  assert.equal(newShift().kit, null);
});
