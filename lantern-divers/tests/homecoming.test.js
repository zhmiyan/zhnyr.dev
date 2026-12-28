import test from "node:test";
import assert from "node:assert/strict";
import { lantern, wildlife } from "../shared/lantern.js";
import { district as d, dist, lineOpen, clear } from "../shared/world.js";
import { subjects } from "../shared/afterglow.js";
function voyage() {
  const map = new Map(),
    db = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const s = {
    phase: "dive",
    id: "crossing",
    chapterDone: true,
    mode: "solo",
    beam: 3,
    crew: [{ slot: 0, pos: d.dock, air: 100, warp: 0 }],
    you: 0,
    now: 1000,
    quest: null,
    carrier: null,
  };
  const g = lantern(d, db);
  g.observe(s);
  const echo = (at, by = 0) => {
    s.now += 2500;
    s.beacon = { at, by, until: s.now + 8000 };
    return g.observe(s);
  };
  return { g, s, db, echo, me: s.crew[0] };
}
test("Night Ferry requires a restored journal and an explicit course, not a stray pulse", () => {
  const { g, s, echo } = voyage();
  assert.equal(typeof g.castOff, "function");
  assert.equal(g.castOff({ ...s, chapterDone: false }), false);
  assert.equal(g.castOff({ ...s, quest: d.requests[0].id }), false);
  assert.equal(g.castOff({ ...s, phase: "waiting" }), false);
  const first = g.ferry.stops[0].at;
  echo(first);
  assert.ok(g.castOff(s));
  g.observe(s);
  assert.equal(g.ferry.step, 0);
  assert.equal(g.ferry.until, 0);
  assert.ok(!g.lead && !g.song.pin && !g.photo);
  assert.deepEqual(g.target(s).at, first);
});
test("a crewmate can light a lamp and another can cross it, but a miss, wall or expired light never scores", () => {
  const { s, g, me, echo } = voyage();
  s.mode = "crew";
  s.crew.push({ slot: 1, pos: d.dock, air: 98, warp: 0 });
  g.castOff(s);
  const lamp = g.ferry.current,
    at = lamp.at,
    near = [at[0], at[1], at[2] + 4];
  assert.equal(g.ferry.inRange(d.dock), false);
  assert.equal(g.ferry.inRange(near), true);
  assert.ok(!echo(d.dock).charged);
  assert.equal(g.ferry.until, 0);
  const blocked = lantern(
    {
      ...d,
      solids: [...d.solids, { at: [at[0], at[1], at[2] + 2], size: [1, 1, 1] }],
    },
    null,
  );
  blocked.observe(s);
  blocked.castOff(s);
  assert.equal(blocked.ferry.inRange(near), false);
  assert.equal(echo(near, 1).charged, lamp);
  assert.equal(g.ferry.step, 0);
  s.now = s.beacon.until;
  me.pos = at;
  assert.equal(g.observe(s).dimmed, lamp);
  assert.equal(g.ferry.step, 0);
  me.pos = near;
  echo(near, 1);
  const end = g.ferry.until;
  echo(d.dock);
  assert.equal(g.ferry.until, end);
  me.pos = at;
  assert.equal(g.observe(s).lamp, lamp);
  assert.equal(g.ferry.step, 1);
  assert.ok(!g.observe(s).lamp);
  assert.equal(g.ferry.until, 0);
});
test("the returning boat keeps lit lamps over a reload and needs the bell at the dock for the finale", () => {
  const { g, s, me, echo, db } = voyage();
  const stale = lantern(d, db);
  assert.ok(g.castOff(s));
  let last = d.dock;
  for (const [i, lamp] of g.ferry.stops.entries()) {
    assert.equal(g.ferry.current, lamp);
    assert.ok(clear(d, lamp.at) && lineOpen(d, last, lamp.at, 0.38));
    assert.ok(dist(last, lamp.at) > 6);
    me.pos = last = lamp.at;
    assert.equal(echo(lamp.at).lamp, lamp);
    const h = lantern(d, db);
    h.observe(s);
    assert.ok(h.castOff(s));
    assert.equal(h.ferry.step, i + 1);
    assert.equal(h.ferry.until, 0);
  }
  assert.equal(g.ferry.current, null);
  assert.deepEqual(g.target(s).at, d.dock);
  assert.equal(g.ferry.land(s), false);
  me.pos = d.dock;
  assert.equal(g.ferry.land(s), true);
  assert.equal(g.ferry.land(s), false);
  assert.ok(g.ferry.arrived && !g.ferry.active);
  stale.observe(s);
  assert.ok(stale.ferry.arrived);
  assert.ok(stale.castOff(s));
  assert.equal(stale.ferry.step, 0);
  stale.ferry.pause();
  assert.ok(lantern(d, db).ferry.arrived);
});
test("air takes precedence; changing activities never leaves a phantom course", () => {
  const { g, s, me, echo } = voyage();
  g.castOff(s);
  me.air = 17;
  me.pos = [2, -5, 0];
  assert.ok(g.target(s).air);
  me.air = 100;
  g.track(wildlife[0].id);
  assert.equal(g.ferry.active, false);
  assert.ok(g.castOff(s));
  assert.ok(g.sail(g.song.sites[0].id));
  assert.ok(!g.ferry.active);
  g.castOff(s);
  g.photoCourse(subjects[0].id);
  assert.ok(!g.ferry.active);
  g.castOff(s);
  me.pos = d.dock;
  assert.ok(g.start(s));
  assert.ok(!g.ferry.active);
  assert.ok(!g.castOff(s));
  g.cancel();
  g.castOff(s);
  const [x, y, z] = g.ferry.current.at;
  echo([x, y, z + 3]);
  me.warp++;
  g.observe(s);
  assert.equal(g.ferry.until, 0);
  s.quest = d.requests[0].id;
  g.observe(s);
  assert.equal(g.ferry.active, false);
  s.quest = null;
  g.castOff(s);
  g.observe(null);
  assert.equal(g.ferry.active, false);
});
