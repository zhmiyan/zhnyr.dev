import test from "node:test";
import assert from "node:assert/strict";
import { district as d, clear, lineOpen, RADIUS } from "../shared/world.js";
import * as game from "../shared/lantern.js";
const state = (pos, by = 0, now = 1000) => ({
  phase: "dive",
  you: 0,
  id: "a",
  mode: "solo",
  chapterDone: true,
  crew: [{ pos, slot: 0, warp: 0, air: 99 }],
  beacon: { at: pos, by, until: now + 8000 },
  now,
});
function memory() {
  const map = new Map();
  return { setItem: (k, v) => map.set(k, v), getItem: (k) => map.get(k) };
}
test("a distant flash gives a lead, not credit; a buddy's close echo charts a species once and survives reload", () => {
  const store = memory(),
    g = game.lantern(d, store),
    q = game.wildlife[0];
  let s = state(d.dock);
  g.observe(s);
  assert.equal(g.found.size, 0);
  assert.equal(g.lead.id, q.id);
  s = state(q.at, 1, 5000);
  s.crew[0].pos = d.dock;
  const v = g.observe(s);
  assert.equal(v.discovery.id, q.id);
  assert.equal(g.lead, null);
  assert.equal(g.found.size, 1);
  assert.ok(!g.observe(s).discovery);
  assert.ok(!g.observe({ ...s, now: 9500 }).discovery);
  assert.ok(game.lantern(d, store).found.has(q.id));
});
test("switching to an idle tab keeps the previous diver's notes and fastest Starwake time", () => {
  const store = memory(),
    first = game.lantern(d, store),
    next = game.lantern(d, store);
  first.observe(state(game.wildlife[0].at));
  const s = state(d.dock);
  s.beacon = null;
  assert.ok(first.start(s));
  for (const gate of game.gates) {
    s.now += 1400;
    s.crew[0].pos = gate;
    first.observe(s);
  }
  first.observe(null);
  assert.ok(first.best > 0);
  next.observe({ ...state(game.wildlife[1].at), id: "next" });
  const reopened = game.lantern(d, store);
  assert.deepEqual(
    [...reopened.found],
    game.wildlife.slice(0, 2).map((a) => a.id),
  );
  assert.equal(reopened.best, first.best);
});

test("no scans through a wall and no dependence on writable storage", () => {
  const a = game.wildlife[0].at,
    b = [a[0], a[1], a[2] + 2];
  const g = game.lantern(
    { ...d, solids: [{ at: [a[0], a[1], a[2] + 1], size: [3, 3, 0.1] }] },
    {
      getItem() {
        throw Error();
      },
      setItem() {
        throw Error();
      },
    },
  );
  g.observe(state(b));
  assert.equal(g.found.size, 0);
  g.observe(state(a, 0, 5500));
  assert.equal(g.found.size, 1);
});

test("Starwake is voluntary post-chapter solo play: ordered lights, best time persisted, no recall finish", () => {
  const store = memory(),
    g = game.lantern(d, store),
    s = state(d.dock);
  s.beacon = null;
  g.observe(s);
  assert.equal(typeof g.start, "function");
  assert.ok(!g.start({ ...s, chapterDone: false }));
  assert.ok(!g.start({ ...s, mode: "crew" }));
  assert.ok(g.start(s));
  const visit = (at, warp = 0) => {
    s.now += 1400;
    s.crew[0] = { ...s.crew[0], pos: at, warp };
    return g.observe(s);
  };
  visit(game.gates[1]);
  assert.equal(g.run.index, 0);
  visit(game.gates[0]);
  assert.equal(g.run.index, 1);
  visit(d.dock, 1);
  assert.equal(g.run, null);
  assert.equal(g.best, null);
  assert.ok(g.start(s));
  let prev = d.dock,
    v;
  for (const gate of game.gates) {
    assert.ok(
      clear(d, gate) && lineOpen(d, prev, gate, RADIUS),
      `${prev} -> ${gate}`,
    );
    v = visit(gate, 1);
    prev = gate;
  }
  assert.equal(g.run, null);
  assert.ok(v.finish > 0);
  assert.equal(game.lantern(d, store).best, v.finish);
});
test("critical air temporarily supersedes normal directions; choose a free path to air", () => {
  const s = state([0, -11, -10]);
  s.crew[0].air = 18;
  s.beacon = null;
  const g = game.lantern(d, memory());
  g.observe(s);
  const target = g.target(s);
  assert.equal(target.air, true);
  assert.ok(lineOpen(d, s.crew[0].pos, target.at, RADIUS));
});

test("the running clock advances between idle snapshots without skewing authoritative splits", () => {
  let now = 0;
  const g = game.lantern(d, memory(), () => now),
    s = state(d.dock);
  s.beacon = null;
  g.observe(s);
  g.start(s);
  s.crew[0].pos = [0, -2, 5];
  s.now += 400;
  g.observe(s);
  now += 1200;
  assert.equal(g.elapsed(), 1200);
  s.now += 1300;
  g.observe(s);
  assert.equal(g.elapsed(), 1300);
  g.cancel();
  assert.equal(g.elapsed(), null);
});

test("manual air detour is reversible, cannot mute a real emergency and keeps the underlying destination", () => {
  const s = state([0, -4.8, -2]);
  s.beacon = null;
  const g = game.lantern(d, memory());
  g.observe(s);
  g.track("jelly");
  const goal = g.target(s);
  assert.equal(typeof g.seekAir, "function");
  assert.equal(g.seekAir(s), true);
  const air = g.target(s);
  assert.equal(air.air, true);
  assert.ok(!air.urgent);
  assert.ok(lineOpen(d, s.crew[0].pos, air.at, 0.36));
  assert.equal(g.seekAir(s), false);
  assert.deepEqual(g.target(s), goal);
  g.seekAir(s);
  s.crew[0].pos = d.pockets[0].at;
  g.observe(s);
  assert.ok(!g.target(s).air);
  assert.equal(g.lead.id, "jelly");
  assert.equal(g.seekAir(s), false);
  s.crew[0].pos = [0, -11.6, -10];
  s.crew[0].air = 9;
  g.observe(s);
  g.seekAir(s);
  assert.equal(g.target(s).urgent, true);
  assert.ok(lineOpen(d, s.crew[0].pos, g.target(s).at, 0.36));
  s.crew[0].air = 88;
  g.observe(s);
  assert.ok(!g.target(s).air);
  g.seekAir(s);
  g.observe(null);
  g.observe(s);
  assert.ok(!g.target(s).air);
});
