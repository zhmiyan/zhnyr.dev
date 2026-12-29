import test from "node:test";
import assert from "node:assert/strict";
import { district as d, dist, clear, swim } from "../shared/world.js";
import { lantern } from "../shared/lantern.js";
import { lesson, strokeTo } from "../shared/pilot.js";
import { bridges, reach, twinKey } from "../shared/twins.js";
import { spring, beds } from "../shared/bloom.js";
import { instruments } from "../content/soundings.js";
function boat(num = 1) {
  const map = new Map(),
    store = {
      getItem: (key) => map.get(key),
      setItem: (key, v) => map.set(key, v),
    };
  const g = lantern(d, store),
    crew = Array.from({ length: num }, (_, slot) => ({
      slot,
      air: 100,
      pos: d.dock,
      warp: 0,
    }));
  const s = {
    id: "voyage",
    phase: "dive",
    you: 0,
    mode: num > 1 ? "crew" : "solo",
    crew,
    now: 1000,
    carrier: null,
    beam: 1,
    quest: null,
    next: d.requests[0].id,
    profile: { lens: 1, completed: [], pearls: 0 },
  };
  const step = () => g.observe(s);
  step();
  const ping = (side, who = 0) => {
    s.now += 2600;
    const at = bridges[g.twins.step].posts[side];
    crew[who].pos = at;
    s.beacon = { by: who, at, until: s.now + 8000 };
    return step();
  };
  const cross = (who = 0) => {
    s.now += 300;
    crew[who].pos = bridges[g.twins.step].at;
    return step();
  };
  return { g, s, crew, map, store, step, ping, cross };
}
test("Twin Lights stays opt-in in solo and starts with clear, non-overlapping beacons", () => {
  const { g, s, ping } = boat();
  assert.ok(g.twins);
  ping(0);
  assert.deepEqual(g.twins.lit, [null, null]);
  assert.equal(g.link(s), true);
  g.observe(s);
  assert.deepEqual(g.twins.lit, [null, null]);
  assert.equal(bridges.length, 3);
  for (const b of bridges) {
    assert.ok(clear(d, b.at));
    for (const pos of b.posts) {
      assert.ok(clear(d, pos));
      assert.ok(dist(pos, b.at) > reach + 1.5);
      for (const other of [spring, ...beds.slice(0, 2), ...instruments])
        assert.ok(
          dist(pos, other.at) > reach + 3.4,
          `${b.name} overlaps ${other.name}`,
        );
    }
  }
});
test("a duet needs two distinct posts, either order, fresh beacons, and a new arrival in the arch", () => {
  const { g, s, crew, step, ping, cross } = boat(2);
  g.link(s);
  const t = g.twins;
  assert.notDeepEqual(t.goal(s).at, t.goal({ ...s, you: 1 }).at);
  const stale = { by: 0, at: bridges[0].posts[0], until: s.now };
  s.beacon = stale;
  step();
  assert.deepEqual(t.lit, [null, null]);
  s.beacon = { ...stale, by: 3, until: s.now + 5000 };
  step();
  assert.deepEqual(t.lit, [null, null]);
  ping(1, 1);
  assert.deepEqual(t.lit, [null, 1]);
  assert.ok(!step().twin);
  ping(1, 0);
  assert.deepEqual(t.lit, [null, 1]);
  crew[1].pos = bridges[0].at;
  ping(0);
  assert.equal(t.open, true);
  step();
  assert.equal(t.step, 0);
  crew[1].pos = d.dock;
  step();
  cross(1);
  assert.equal(t.step, 1);
  assert.deepEqual(t.rows, [[0, 1, 1]]);
  assert.equal(t.duets, 1);
  assert.equal(s.profile.pearls, 0);
  assert.equal(s.quest, null);
});
test("two observers converge even when one chart is closed; a survivor can finish and keeps the real contributors", () => {
  const { g, s, crew, ping, cross, step, map, store } = boat(2);
  const also = lantern(d);
  const other = () => also.observe({ ...s, you: 1 });
  other();
  g.link(s);
  ping(0);
  other();
  also.link({ ...s, you: 1 });
  ping(1, 1);
  other();
  cross();
  other();
  assert.deepEqual(g.twins.rows, also.twins.rows);
  ping(0, 1);
  crew.pop();
  step();
  s.now += 600000;
  step();
  assert.equal(g.twins.lit[0], 1);
  ping(1);
  cross();
  ping(1);
  ping(0);
  assert.equal(map.has(twinKey), false);
  cross();
  assert.equal(g.twins.done, true);
  assert.equal(g.twins.duets, 2);
  assert.equal(g.twins.worn, true);
  assert.equal(g.twins.total, 1);
  step();
  assert.equal(g.twins.total, 1);
  const last = g.twins.rows;
  g.twins.wear(false);
  g.observe(null);
  assert.equal(g.twins.step, 0);
  const replay = lantern(d, store);
  assert.equal(replay.twins.worn, false);
  assert.equal(replay.twins.best, 2);
  assert.deepEqual(replay.twins.last, last);
  assert.equal(replay.twins.pinned, false);
});
test("air, story, beacon expiry and route changes never steal a player or grant unearned completion", () => {
  const { s, g, crew, ping, step } = boat(2);
  g.link(s);
  ping(0);
  crew[0].air = 15;
  assert.ok(g.target(s).air);
  crew[0].air = 95;
  s.quest = d.requests[0].id;
  step();
  ping(1, 1);
  assert.equal(g.link(s), false);
  assert.ok(!g.target(s).twin);
  s.quest = null;
  step();
  assert.equal(g.twins.open, false);
  assert.deepEqual(g.twins.lit, [0, null]);
  assert.ok(g.garden(s, "ember"));
  assert.equal(g.twins.pinned, false);
  assert.ok(g.link(s));
  assert.equal(g.bloom.pin, null);
  assert.equal(g.lead, null);
  g.resumeStory(s);
  assert.ok(!g.twins.pinned);
  assert.equal(g.twins.wear(true), false);
  assert.equal(g.twins.worn, false);
});
test("guide can swim every post and arch with level mode active; lights still require manual pulses", () => {
  const { s, g, crew, step } = boat();
  g.link(s);
  for (const b of bridges) {
    for (const stage of [0, 1, 2]) {
      let i = 0;
      const prev = g.twins.step;
      while (i++ < 550 && g.twins.step === prev) {
        const leg = lesson(s, g, g.target(s), { follow: false });
        assert.ok(leg);
        if (!leg.hold) break;
        const p = crew[0].pos;
        crew[0].pos = swim(d, p, strokeTo(p, leg.at, 0), 0.05);
        s.now += 50;
        step();
      }
      assert.ok(i < 550, `${b.name}/${stage} stalled at ${crew[0].pos}`);
      if (stage < 2) {
        assert.ok(g.twins.near(s) != null);
        s.now += 2500;
        s.beacon = { by: 0, at: crew[0].pos, until: s.now + 8000 };
        step();
      } else assert.equal(g.twins.step, prev + 1);
    }
  }
  assert.ok(g.twins.done);
  assert.equal(g.twins.duets, 0);
  assert.equal(g.twins.total, 1);
});
test("invalid souvenirs and unavailable storage do not unlock or interrupt the next voyage", () => {
  for (const content of [
    "bad",
    JSON.stringify({ last: [[0, 99, 2]], best: 3, total: 5 }),
    JSON.stringify({
      last: [
        [0, 1, 0],
        [0, 1, 3],
        [2, 2, -1],
      ],
      best: 2,
      total: 1,
    }),
  ]) {
    const g = lantern(d, {
      getItem: (key) => (key === twinKey ? content : null),
    });
    assert.equal(g.twins.total, 0);
    assert.equal(g.twins.worn, false);
  }
  const { g, store, s, ping, cross } = boat();
  store.setItem = () => {
    throw Error("blocked");
  };
  g.link(s);
  for (const b of bridges) {
    ping(0);
    ping(1);
    cross();
  }
  g.refresh();
  assert.equal(g.twins.total, 1);
  assert.ok(g.twins.worn);
});

test("Daybreak stays clear of the pilings and the puffer; flight labels agree with the actual crew", async () => {
  const first = bridges[0];
  assert.ok(
    dist(first.posts[0], [-3.4, -3.3, 3]) > 8,
    "the Sun approach should clear the left post",
  );
  assert.ok(
    dist(first.at, [1.9, -3.5, -1.4]) > 3,
    "the arch should clear the puffer",
  );
  const { flightStats } = await import("../shared/twins.js");
  assert.equal(
    flightStats([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]),
    "0 / 3 DUETS    ·    1 CONTRIBUTOR",
  );
  assert.match(
    flightStats([
      [0, 1, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]),
    /2 CONTRIBUTORS$/,
  );
});
