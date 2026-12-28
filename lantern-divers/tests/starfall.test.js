import test from "node:test";
import assert from "node:assert/strict";
import { district as d } from "../shared/world.js";
import { lantern } from "../shared/lantern.js";
function store() {
  const values = new Map();
  return { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v) };
}
function pilot(db = store()) {
  const guide = lantern(d, db),
    s = {
      phase: "dive",
      id: "one",
      mode: "solo",
      now: 0,
      crew: [{ slot: 0, pos: d.dock, air: 100, warp: 0 }],
      you: 0,
      quest: null,
      carrier: null,
      chapterDone: true,
    };
  guide.observe(s);
  return { s, db, g: guide, sky: guide.sky };
}
function play(sky, track = true, step = 1 / 30) {
  const events = [];
  for (let i = 0; i < 4000 && sky.phase === "sailing"; i++) {
    if (track) sky.aim(sky.next.x);
    else sky.aim(-0.8);
    const e = sky.tick(step);
    if (e) events.push(e);
  }
  return events;
}
test("a skiff starts at a breathing mooring, never with a request, submerged or in Starwake", () => {
  const { g, s, sky } = pilot();
  assert.ok(sky, "skiff exists");
  for (const x of [
    { phase: "waiting" },
    { quest: "tideglass/bell" },
    { crew: [{ ...s.crew[0], pos: [0, -2, 6] }] },
    { crew: [{ ...s.crew[0], pos: [8, -0.6, 2] }] },
  ])
    assert.equal(g.castSkiff({ ...s, ...x }), false);
  assert.ok(g.start(s));
  assert.equal(g.castSkiff(s), false);
  g.cancel();
  assert.ok(g.castSkiff(s));
  assert.equal(sky.phase, "ready");
  assert.equal(sky.select(2), false);
  assert.equal(sky.begin(), true);
  sky.pause();
  const then = sky.time;
  sky.tick(12);
  assert.equal(sky.time, then);
  sky.resume();
  sky.tick(10);
  assert.ok(sky.time <= 0.2);
  g.observe({ ...s, quest: "tideglass/bell" });
  assert.equal(sky.phase, "closed");
  assert.equal(sky.completed, 0);
});
test("three playable tides: valid scores, unique catches and no lost unlocks on replay or tab handoff", () => {
  const { g, s, db, sky } = pilot(),
    stale = lantern(d, db);
  g.castSkiff(s);
  for (let i = 0; i < 3; i++) {
    assert.ok(sky.select(i));
    assert.ok(sky.begin());
    const wave = sky.wave;
    const events = play(sky, true, i === 2 ? 0.14 : 0.02);
    assert.equal(sky.phase, "won");
    assert.equal(sky.caught, wave.count);
    assert.equal(events.length, wave.count);
    assert.equal(new Set(events.map((e) => e.index)).size, wave.count);
    assert.equal(sky.streak, wave.count);
    assert.equal(sky.completed, i + 1);
    assert.equal(sky.tint, wave.color);
    assert.ok(sky.best[i] > 0);
  }
  assert.ok(sky.wear(0));
  stale.observe(s);
  assert.equal(stale.sky.completed, 3);
  assert.equal(stale.sky.tint, sky.tint);
  const saved = sky.best.slice();
  assert.ok(sky.select(0));
  assert.ok(sky.begin());
  play(sky, false);
  assert.equal(sky.phase, "missed");
  assert.deepEqual(sky.best, saved);
  assert.equal(sky.completed, 3);
  assert.equal(sky.wear(7), false);
  g.observe(null);
  assert.equal(sky.phase, "closed");
  assert.equal(pilot(db).sky.completed, 3);
});
test("pulse catches a near miss, cannot be spammed, and never advances through a pause", () => {
  const { s, g, sky } = pilot();
  g.castSkiff(s);
  sky.begin();
  sky.aim(sky.next.x + (sky.next.x > 0 ? -0.34 : 0.34));
  while (sky.next.at - sky.time > 0.42) sky.tick(0.08);
  assert.equal(sky.pulse(), true);
  assert.equal(sky.pulse(), false);
  assert.ok(sky.field > 0);
  const t = sky.time;
  sky.pause();
  sky.tick(3);
  assert.equal(sky.time, t);
  assert.equal(sky.pulse(), false);
  sky.resume();
  while (!sky.recent) sky.tick(0.05);
  assert.equal(sky.caught, 1);
  assert.equal(sky.recent.gain, 100);
  sky.close();
  assert.equal(sky.stars.length, 0);
  assert.equal(sky.completed, 0);
});
test("calm tide and color preference survive reload; corrupt records cannot open later tides", () => {
  const { s, g, sky, db } = pilot();
  sky.calmSea(true);
  g.castSkiff(s);
  sky.begin();
  sky.calmSea(false);
  sky.tick(0.1);
  assert.ok(sky.time < 0.1);
  play(sky);
  assert.equal(sky.completed, 1);
  assert.ok(sky.wear(-1));
  const loaded = pilot(db).sky;
  assert.ok(loaded.calm);
  assert.equal(loaded.tint, null);
  assert.ok(!loaded.wear(1));
  db.setItem(
    "lantern-divers/starfall-v1",
    JSON.stringify({ ids: ["iris"], tint: 2, best: [-3, 99.2, 97000] }),
  );
  const invalid = pilot(db).sky;
  assert.equal(invalid.completed, 0);
  assert.equal(invalid.tint, null);
  assert.deepEqual(invalid.best, [0, 0, 0]);
});
