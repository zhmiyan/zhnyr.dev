import test from "node:test";
import assert from "node:assert/strict";
import { boot, simulate } from "../core/physics.js";
import { Match } from "../core/match.js";
import { TABLES, spawn, score, FIRST_BOSS } from "../core/table.js";
await boot();
const sky = 3;
function shot(deg, pct) {
  const a = (deg * Math.PI) / 180;
  return { x: (Math.sin(a) * pct) / 100, y: (-Math.cos(a) * pct) / 100 };
}
test("first delivery collects the three live stars in flight; no repeat, no credit for near misses", () => {
  assert.equal(TABLES[sky]?.name, "Moonrise Pier");
  const r = simulate(spawn(1), 0, shot(0, 72), sky);
  assert.equal(score(r.end[0], sky), 5);
  assert.deepEqual(
    r.pickups.map((p) => [p.star, p.seat]),
    [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  );
  assert.ok(
    r.pickups.every(
      (p, i) =>
        p.at > 0 && p.at < r.duration && (!i || p.at > r.pickups[i - 1].at),
    ),
  );
  assert.deepEqual(simulate(spawn(1), 0, shot(0, 18), sky).pickups, []);
  assert.deepEqual(simulate(spawn(1), 0, shot(0, 72), 0).pickups, []);
});

test("six timetabled stops, with a livelier pop bumper than a regular mug", () => {
  assert.equal(TABLES.filter((t) => t.stars).length, 6);
  const testHit = (layout, kind) => {
    const { x, y, r } = TABLES[layout].obstacles.find((o) => o.kind === kind);
    return (
      simulate([[x, y + r + 0.65]], 0, shot(0, 38), layout).end[0][1] - y - r
    );
  };
  assert.ok(testHit(5, "pop") > testHit(0, "coffee") + 0.35);
});

function flick(g, deg, pct, now = 0) {
  assert.ok(
    g.play(g.active, { type: "flick", turn: g.key, ...shot(deg, pct) }, now),
  );
  assert.equal(g.phase, "rolling");
  const frame = g.view(now);
  g.advance(now + 4000);
  return frame;
}
test("run banks stars only on settlement, requires a dock and allows up to four shots", () => {
  const g = new Match(1, "run", 0, sky);
  assert.deepEqual(g.view(0).owners, [-1, -1, -1]);
  const flight = flick(g, 0, 58);
  assert.deepEqual(flight.owners, [-1, -1, -1]);
  assert.equal(flight.trace.pickups.length, 3);
  assert.deepEqual(g.view(5000).owners, [0, 0, 0]);
  assert.equal(g.phase, "aim");
  assert.equal(flick(g, 0, 15, 5000).trace.pickups.length, 0);
  const miss = new Match(1, "run", 0, sky);
  miss.caps = [TABLES[sky].goal];
  for (let n = 0; n < 4; n++) {
    assert.equal(miss.phase, "aim");
    assert.equal(miss.deadline, null);
    flick(miss, 90, 5, n * 5000);
  }
  assert.equal(miss.phase, "result");
  assert.deepEqual(miss.view(20000).winners, []);
  assert.equal(miss.scores[0], 0);
});

import { routes } from "../scripts/routes.mjs";
test("each run can be cleared with a bullseye using real integer slider inputs", () => {
  for (const [i, paths] of routes.entries()) {
    const g = new Match(1, "run", 0, sky + i);
    for (const [n, [deg, pct]] of paths.entries()) flick(g, deg, pct, n * 5000);
    const result = g.view(30000);
    assert.deepEqual(result.owners, [0, 0, 0], TABLES[g.layout].name);
    assert.deepEqual(result.winners, [0]);
    assert.deepEqual(result.scores, [5]);
    assert.equal(result.limit, 4);
  }
});

test("Star Scramble: whoever touches owns the bonus, including a rival you bump. No farming.", () => {
  const g = new Match(2, "party", 0, sky);
  g.caps = [
    [3.6, 7.6],
    [3.6, 6.87],
  ];
  const f = flick(g, 0, 42);
  assert.equal(f.limit, 3);
  assert.equal(g.view(4500).owners[0], 1);
  assert.deepEqual(g.scores, [0, 2]);
  flick(g, 180, 32, 5000);
  assert.deepEqual(g.scores, [0, 2]);
  assert.ok(!g.play(0, { type: "hold", turn: f.turn }, 10000));
  for (let n = 0; n < 4; n++)
    assert.ok(g.play(g.active, { type: "hold", turn: g.key }, 10001 + n));
  assert.deepEqual(g.view(11000).winners, [1]);
});

test("Scramble spreads five stars around every table without a straight opening sweep", () => {
  for (let layout = sky; layout < FIRST_BOSS; layout++) {
    const g = new Match(4, "party", 0, layout);
    assert.equal(g.owners.length, 5);
    assert.equal(new Match(1, "run", 0, layout).owners.length, 3);
    assert.deepEqual(flick(g, 0, 5).trace.pickups, [], "spawn clear");
  }
  const g = new Match(2, "party", 0, sky);
  const flight = flick(g, 10, 70);
  assert.equal(flight.trace.pickups.length, 1);
});
