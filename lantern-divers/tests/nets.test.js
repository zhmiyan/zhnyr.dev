import test from "node:test";
import assert from "node:assert/strict";
import {
  district as d,
  dist,
  lineOpen,
  swim,
  airSource,
} from "../shared/world.js";
import { bearingTarget } from "../shared/navigation.js";
import { lantern } from "../shared/lantern.js";
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
};
function dive(db = memory()) {
  const guide = lantern(d, db),
    me = { slot: 0, pos: d.dock, warp: 0, air: 100 },
    s = {
      phase: "dive",
      mode: "solo",
      id: "reef",
      you: 0,
      crew: [me],
      quest: null,
      carrier: null,
      now: 9000,
      chapterDone: true,
    };
  guide.observe(s);
  return { guide, me, s, n: guide.nets, db };
}
test("a net is only playable in its own sheltered pocket; three progressively tangled knots are soluble in par", () => {
  const { guide, s, me, n, db } = dive();
  assert.ok(n, "rescue rules exist");
  assert.deepEqual(
    n.sites.map((a) => a.order.length),
    [4, 5, 6],
  );
  for (const a of n.sites) {
    assert.ok(guide.rescue(s, a.id));
    assert.equal(n.open(s), null);
    me.pos = a.at;
    const b = n.open(s);
    assert.ok(b);
    assert.ok(b.crossings > 0);
    assert.equal(b.moves, 0);
    assert.equal(b.swap(-1, 1), false);
    assert.equal(b.swap(0, 0), false);
    assert.equal(b.undo(), false);
    assert.equal(n.keep(s), null);
    assert.ok(b.swap(0, 1));
    assert.ok(b.undo());
    assert.deepEqual(b.order, a.order);
    for (let i = 0; i < b.par; i++) {
      const count = b.crossings;
      assert.ok(b.swap(...b.hint()));
      assert.ok(b.crossings < count);
    }
    assert.equal(b.crossings, 0);
    assert.equal(b.moves, b.par);
    assert.equal(b.hint(), null);
    assert.equal(n.keep(s), a);
    assert.equal(n.keep(s), null);
    assert.equal(n.best.get(a.id), b.par);
    assert.equal(n.buddy, a);
  }
  assert.equal(n.freed.size, 3);
  assert.ok(n.perfect);
  assert.ok(n.wear(null));
  assert.equal(dive(db).n.buddy, null);
  const other = dive(db).n;
  assert.ok(other.wear(n.sites[1].id));
  assert.equal(dive(db).n.buddy.id, n.sites[1].id);
});
test("all air shelters are navigable on the real compass; emergencies, active requests and switched pins win", () => {
  for (const i of [null, 0, 1, 2])
    for (const j of [0, 1, 2]) {
      const { guide: g, s, n, me } = dive();
      const site = n.sites[j];
      if (i !== null) me.pos = n.sites[i].at;
      assert.ok(g.rescue(s, site.id));
      for (let tick = 0; tick < 330 && !n.reachable(s); tick++) {
        const p = me.pos,
          tar = g.target(s);
        const [x, y, z] = tar.at.map((v, k) => v - p[k]);
        const pitch = Math.atan2(y, Math.hypot(x, z));
        me.pos = swim(
          d,
          p,
          {
            f: 0.78 * Math.cos(pitch),
            s: 0,
            v: 0.78 * Math.sin(pitch),
            yaw: Math.atan2(-x, -z),
          },
          0.05,
        );
      }
      assert.equal(airSource(d, me.pos), site.spring);
      assert.ok(n.reachable(s));
      const b = n.open(s);
      b.swap(0, 1);
      me.pos = [1, -5, 1];
      me.air = 12;
      assert.ok(g.target(s).air);
      assert.equal(n.keep(s), null);
      me.pos = site.at;
      me.air = 100;
      assert.equal(n.open(s).moves, 1);
      s.quest = d.requests[0].id;
      g.observe(s);
      assert.equal(n.open(s), null);
      assert.equal(g.rescue(s, site.id), false);
      assert.deepEqual(g.target(s), bearingTarget(d, s));
      s.quest = null;
      g.sail(g.song.sites[0].id);
      assert.equal(n.pin, null);
      g.rescue(s, site.id);
      g.photoCourse("puffer");
      assert.equal(n.pin, null);
      g.rescue(s, site.id);
      g.track("ray");
      assert.equal(n.pin, null);
      g.rescue(s, site.id);
      g.castOff(s);
      assert.equal(n.pin, null);
      assert.equal(g.rescue(s, site.id), false);
      g.observe(null);
      assert.equal(n.pin, null);
    }
});
test("only a fresh, visible buddy pulse grants a single team pull, never the last move", () => {
  const { guide: g, s, n, me } = dive();
  const a = n.sites[1];
  s.mode = "crew";
  s.crew.push({ slot: 1, pos: a.at });
  me.pos = a.at;
  g.rescue(s, a.id);
  const b = n.open(s);
  assert.equal(typeof n.pull, "function");
  assert.equal(n.pull(s), false);
  const ping = (by, at, until) => {
    s.beacon = { by, at, until };
    g.observe(s);
  };
  ping(0, a.at, 12001);
  assert.equal(n.pull(s), false);
  ping(1, a.at, s.now);
  assert.equal(n.pull(s), false);
  ping(1, d.dock, 17001);
  assert.equal(n.pull(s), false);
  ping(1, a.at, 17500);
  assert.ok(n.pull(s));
  assert.ok(b.assisted);
  assert.equal(b.moves, 1);
  assert.equal(n.pull(s), false);
  ping(1, a.at, 19000);
  assert.equal(n.pull(s), false);
  b.reset();
  assert.equal(b.moves, 0);
  assert.equal(n.pull(s), false);
  while (b.moves < b.par - 1) b.swap(...b.hint());
  assert.equal(n.pull(s), false);
  assert.equal(n.freed.size, 0);
  b.swap(...b.hint());
  assert.equal(n.keep(s), a);
  assert.ok(!g.lead);
  assert.equal(n.buddy.id, a.id);
});
test("nets are independent of pending saves and reject bad records and worse replays", () => {
  const db = memory();
  db.setItem(
    "lantern-divers/ghost-nets-v1",
    JSON.stringify({ ids: ["bad"], buddy: "bad", best: { aster: -2 } }),
  );
  const stale = lantern(d, db);
  const { guide: g, s, me, n } = dive(db),
    a = n.sites[0];
  assert.equal(n.buddy, null);
  assert.equal(n.wear(a.id), false);
  me.pos = a.at;
  for (const again of [false, true]) {
    g.rescue(s, a.id);
    const board = n.open(s);
    if (again) {
      board.swap(0, 1);
      board.swap(0, 1);
    }
    for (let i = 0; i < a.order.length && board.crossings; i++)
      board.swap(...board.hint());
    assert.ok(n.keep(s));
    assert.equal(n.best.get(a.id), board.par);
  }
  stale.observe(s);
  assert.equal(stale.nets.buddy.id, a.id);
  const bad = dive({
    getItem: () => null,
    setItem: () => {
      throw Error("full");
    },
  });
  bad.me.pos = a.at;
  bad.guide.rescue(bad.s, a.id);
  const board = bad.n.open(bad.s);
  for (let i = 0; i < board.par; i++) board.swap(...board.hint());
  bad.n.keep(bad.s);
  bad.n.refresh();
  assert.equal(bad.n.buddy.id, a.id);
});
