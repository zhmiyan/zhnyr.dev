import test from "node:test";
import assert from "node:assert/strict";
import { district as d, dist, lineOpen, clear, swim } from "../shared/world.js";
import { lantern } from "../shared/lantern.js";
import { lesson, strokeTo } from "../shared/pilot.js";
import {
  den,
  shrines,
  foxKey,
  windowAt,
  score,
  reach,
} from "../shared/foxfire.js";
import { pocket, stamp, visit, guestOf } from "../shared/pocket.js";
function dive(count = 1) {
  const disk = new Map(),
    db = {
      getItem: (k) => disk.get(k) ?? null,
      setItem: (k, v) => disk.set(k, v),
    };
  const g = lantern(d, db),
    crew = Array.from({ length: count }, (_, slot) => ({
      slot,
      air: 100,
      pos: d.dock,
      warp: 0,
    }));
  const s = {
    id: "test",
    phase: "dive",
    mode: count > 1 ? "crew" : "solo",
    crew,
    you: 0,
    quest: null,
    beam: 1,
    next: d.requests[0].id,
    carrier: null,
    profile: { completed: [], lens: 1, pearls: 0 },
    now: 2560,
  };
  const tick = () => g.observe(s),
    f = g.fox;
  tick();
  function ping(who = 0, at = f.current.at, gold = true) {
    const diver = crew.find((c) => c.slot === who);
    diver.pos = at;
    s.now = Math.ceil(s.now / 6400 + 1) * 6400 + (gold ? 3200 : 0);
    s.beacon = { by: who, at: [...at], until: s.now + 8000 };
    return tick().fox;
  }
  return { s, crew, disk, db, g, tick, f, ping };
}
test("A fresh solo course: no accidental call, stale beacon, free credit or skipped shrine", () => {
  const { g, f, s, crew, tick, ping } = dive();
  assert.equal(ping(0, den.at), undefined);
  assert.ok(g.escort(s));
  tick();
  assert.equal(f.leader, null);
  assert.equal(ping(0, shrines[0].at), undefined);
  assert.equal(ping(0, den.at).kind, "call");
  assert.equal(f.leader, 0);
  assert.equal(f.step, 0);
  assert.equal(ping(0, shrines[2].at), undefined);
  assert.equal(f.step, 0);
  s.beacon = { at: shrines[0].at, by: 0, until: s.now };
  tick();
  assert.equal(f.step, 0);
  const event = ping(0, shrines[0].at, false);
  assert.equal(event.kind, "light");
  assert.equal(f.step, 1);
  assert.equal(f.rows[0].gold, false);
  tick();
  assert.equal(f.step, 1);
  assert.equal(s.profile.pearls, 0);
});
test("Every guide leg can be swum with standard server controls, no teleport, with a fresh input at each stop", () => {
  const { g, f, s, crew, tick, ping, db } = dive();
  g.escort(s);
  for (const goal of [den, ...shrines]) {
    assert.equal(f.current, goal);
    assert.ok(clear(d, goal.at));
    let i = 0;
    for (; i < 560; i++) {
      const leg = lesson(s, g, g.target(s));
      assert.ok(leg.phase.startsWith("fox-"));
      if (!leg.hold) break;
      const p = crew[0].pos;
      crew[0].pos = swim(d, p, strokeTo(p, leg.at, 0), 0.05);
      s.now += 50;
      tick();
    }
    assert.ok(i < 560, goal.name + " unreachable " + crew[0].pos);
    assert.ok(
      dist(crew[0].pos, goal.at) <= reach && lineOpen(d, crew[0].pos, goal.at),
    );
    assert.equal(f.action(s), goal === den ? "Call" : "Light");
    assert.ok(ping(0, crew[0].pos));
  }
  assert.ok(f.done);
  assert.equal(f.total, 1);
  assert.equal(f.best, 3);
  assert.deepEqual(score(f.last), { gold: 3, relays: 0 });
  assert.equal(lesson(s, g, g.target(s)).phase, "fox-done");
  assert.equal(ping(0, den.at), undefined);
  assert.equal(f.total, 1);
  const copy = lantern(d, db);
  assert.equal(copy.fox.total, 1);
  assert.equal(copy.fox.step, 0);
  assert.deepEqual(copy.fox.last, f.last);
});
test("A scout must wait for Nori, then can pass the lead at the same bell; both clients see the same result", () => {
  const { g, f, s, crew, ping, db } = dive(2),
    mate = lantern(d, { getItem: () => null, setItem() {} });
  g.escort(s);
  const observe = () => mate.observe({ ...s, you: 1 });
  observe();
  ping();
  observe();
  assert.equal(mate.fox.leader, 0);
  assert.ok(mate.escort({ ...s, you: 1 }));
  crew[1].pos = shrines[0].at;
  assert.equal(mate.fox.action({ ...s, you: 1 }), "Wait");
  assert.equal(ping(1), undefined);
  observe();
  for (const [i, gate] of shrines.entries()) {
    crew[f.leader].pos = gate.at;
    const by = (i + 1) % 2;
    const e = ping(by, gate.at, i !== 1);
    observe();
    assert.ok(e);
    assert.equal(e.relay, true);
    assert.equal(e.by, by);
    if (!f.done) assert.equal(f.leader, by);
  }
  assert.deepEqual(f.last, mate.fox.last);
  assert.deepEqual(score(f.last), { gold: 2, relays: 3 });
  assert.equal(f.best, 2);
  assert.equal(f.total, 1);
  assert.ok(db.getItem(foxKey));
});
test("Leader recall, a departure and a crew request return Nori to the latest refuge, never strand the survivor", () => {
  const { g, f, s, crew, ping, tick } = dive(2);
  g.escort(s);
  ping();
  ping();
  crew[0].warp++;
  crew[0].pos = d.dock;
  assert.equal(tick().fox.kind, "safe");
  assert.equal(f.leader, null);
  assert.equal(f.current, shrines[0]);
  assert.equal(f.step, 1);
  assert.equal(ping(1).kind, "call");
  crew.splice(1, 1);
  tick();
  assert.equal(f.leader, null);
  assert.equal(f.step, 1);
  ping();
  s.quest = d.requests[0].id;
  tick();
  assert.equal(f.leader, null);
  assert.ok(!g.target(s).fox);
  assert.equal(g.escort(s), false);
  assert.equal(ping(), undefined);
  s.quest = null;
  tick();
  assert.equal(f.step, 1);
  assert.equal(f.current, shrines[0]);
  ping();
  ping();
  ping();
  assert.ok(f.done);
});
test("Air and Meet win. Changing route does not spend cargo or leak a second personal pin. A new boat resets only the trip.", () => {
  const { g, f, s, crew, ping, tick } = dive(2);
  g.link(s);
  g.escort(s);
  assert.equal(g.twins.pinned, false);
  ping();
  ping();
  crew[0].air = 14;
  assert.ok(g.target(s).air);
  assert.equal(lesson(s, g, g.target(s)).phase, "air");
  crew[0].air = 100;
  g.meet(s, 1);
  assert.equal(g.target(s).meet, 1);
  g.meet(s, null);
  assert.ok(g.target(s).fox);
  assert.ok(g.resumeStory(s));
  assert.equal(f.pinned, false);
  assert.equal(f.step, 1);
  g.escort(s);
  g.link(s);
  assert.equal(f.pinned, false);
  g.escort(s);
  s.id = "second";
  tick();
  assert.equal(f.step, 0);
  assert.equal(f.leader, null);
  assert.equal(f.pinned, false);
});
test("Timing is optional and scored on the emitted beacon, not the frame or the partner clock", () => {
  const { g, f, s, crew, ping, tick } = dive();
  g.escort(s);
  ping();
  assert.ok(windowAt(3200).bright);
  assert.equal(windowAt(0).bright, false);
  const at = shrines[0].at;
  crew[0].pos = at;
  s.now = 25600;
  s.beacon = { by: 0, at, until: 22400 + 8000 };
  assert.equal(tick().fox.gold, true);
  assert.equal(f.step, 1);
});
test("Original aquarium snapshots round trip unchanged. A visiting fox cannot unlock the new home seat.", () => {
  const code = "#reef=1.2.01b.1.2088.6491.4485.7787";
  assert.equal(stamp(visit(code)), code);
  const { g, f, s, ping, db } = dive();
  const reef = pocket(db, g);
  assert.equal(reef.toggle(12), false);
  g.escort(s);
  ping();
  ping();
  ping();
  ping();
  assert.ok(reef.owned.includes(12));
  assert.ok(reef.toggle(12));
  const next = stamp(guestOf(reef.view, 12, reef.owned));
  assert.equal(visit(next).guest, 12);
  assert.ok(visit(next).fish.includes(12));
  const other = dive(),
    recipient = pocket(other.db, other.g);
  assert.ok(recipient.pin(visit(next)));
  assert.equal(recipient.toggle(12), false);
  assert.equal(recipient.kept.guest, 12);
});
test("Damaged histories do not unlock a fox. Full storage preserves an earned crossing in this tab.", () => {
  for (const raw of [
    "bad",
    JSON.stringify({
      ids: [],
      last: Array(3).fill({ from: 0, by: 8, gold: true }),
      total: 1,
    }),
    JSON.stringify({ ids: [], total: 10, last: [null, null, null] }),
  ]) {
    const g = lantern(d, { getItem: (k) => (k === foxKey ? raw : null) });
    assert.equal(g.fox.total, 0);
    assert.equal(g.fox.last, null);
  }
  const { g, f, s, ping, db } = dive();
  db.setItem = () => {
    throw Error("full");
  };
  g.escort(s);
  ping();
  ping();
  ping();
  ping();
  g.refresh();
  assert.equal(f.total, 1);
  assert.equal(f.best, 3);
});

test("Nori clears the helmet in an aligned camera and still stays inside call range", async () => {
  const { foxFrame } = await import("../shared/foxfire.js");
  for (const aspect of [320 / 740, 390 / 844, 1, 16 / 9, 844 / 390]) {
    for (const done of [false, true]) {
      const { side, size, shoulder, back } = foxFrame(aspect, false, done, 2.5);
      assert.ok(
        side < reach && side > size * 0.45 + 0.38,
        "art stays close to the marker but outside the diver silhouette",
      );
      const bound = Math.tan((31 * Math.PI) / 180) * back * aspect;
      assert.ok(shoulder + 0.44 < bound, "helmet in frame");
      assert.ok(
        Math.abs(side - shoulder) + size * 0.51 < bound,
        "fox in frame",
      );
      const swim = foxFrame(aspect, true, false, 2);
      assert.ok(swim.side > side);
      assert.ok(
        Math.abs(swim.side - swim.shoulder) + swim.size * 0.56 < bound,
        "companion in frame",
      );
    }
  }
});
