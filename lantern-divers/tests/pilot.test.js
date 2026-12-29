import test from "node:test";
import assert from "node:assert/strict";
import {
  district as d,
  swim,
  dist,
  atDock,
  REACH,
  lineOpen,
} from "../shared/world.js";
import { lantern } from "../shared/lantern.js";
import { lesson, strokeTo, tripLog, extraKeys } from "../shared/pilot.js";
function trip() {
  const store = new Map(),
    db = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
    guide = lantern(d, db),
    me = { pos: d.dock, slot: 0, air: 100, warp: 0 },
    s = {
      phase: "dive",
      mode: "solo",
      id: "test",
      you: 0,
      crew: [me],
      next: d.requests[0].id,
      quest: null,
      carrier: null,
      profile: { lens: 1, completed: [], pearls: 0 },
      now: 0,
      beam: 1,
    };
  guide.observe(s);
  const note = (opts) => lesson(s, guide, guide.target(s), opts);
  return { s, me, guide, note, db, store };
}
test("distinguish the offer, premature use, pickup, turn, hand-in and workshop", () => {
  const { s, me, note } = trip();
  assert.equal(note().phase, "offer");
  assert.match(note().hint, /request/i);
  me.pos = [0, -2, 2];
  assert.equal(note().phase, "pier");
  assert.match(note().why, /moor/i);
  s.quest = s.next;
  assert.equal(note().phase, "out");
  assert.match(note().why, /2 m/);
  assert.match(note().hint, /aim/);
  me.pos = d.requests[0].at;
  assert.equal(note().phase, "take");
  s.carrier = 0;
  assert.equal(note().phase, "home");
  me.pos = d.dock;
  assert.equal(note().phase, "bank");
  s.quest = s.carrier = null;
  s.profile.completed.push(s.next);
  s.next = d.requests[1].id;
  s.profile.pearls = 3;
  assert.equal(note().phase, "fit");
  assert.match(note().detail, /Amber/);
  assert.match(note().detail, /at the pier.*workshop/i);
});
test("the compass respects level swim, both devices, blocked turns and emergency air", () => {
  const { s, me, note, guide } = trip();
  s.quest = s.next;
  assert.match(note({ follow: false }).hint, /C.*4.8/);
  assert.match(note({ follow: false, touch: true }).hint, /Dive.*4.8/);
  me.pos = d.requests[0].at;
  s.carrier = 0;
  assert.match(note({ follow: false }).hint, /Space/);
  assert.match(note({ follow: false, touch: true }).hint, /Up/);
  me.air = 15;
  assert.equal(note().phase, "air");
  assert.equal(note().step, 0);
  me.air = 96;
  s.quest = d.requests[1].id;
  s.carrier = null;
  s.beam = 2;
  me.pos = d.dock;
  assert.ok(guide.target(s).via);
  assert.match(note().detail, /entrance|bow|passage/i);
});
test("both seats know who can deliver, and a helper receives no invented pearls", () => {
  const { s, note, db } = trip();
  s.mode = "crew";
  s.crew.push({ pos: d.requests[0].at, slot: 1, air: 66 });
  s.quest = s.next;
  s.carrier = 1;
  assert.equal(note().phase, "escort");
  assert.match(note().detail, /Diver 2/);
  assert.match(note().why, /carrier/i);
  const log = tripLog(db);
  log.record(s, null, {});
  const after = { ...s, next: d.requests[1].id, quest: null, carrier: null };
  log.record(after, s, {});
  assert.match(log.lines[0], /crew/i);
  assert.doesNotMatch(log.lines[0], /\+3/);
});
test("durable shore note uses only banked personal outcomes; no double count or saved transient pins", () => {
  const { s, db, store } = trip();
  s.quest = s.next;
  const log = tripLog(db);
  log.record(s, null, {});
  const bank = {
    ...s,
    quest: null,
    next: d.requests[1].id,
    profile: { completed: [s.next], pearls: 3, lens: 1 },
  };
  log.record(bank, s, {});
  log.record(bank, bank, {});
  assert.equal(log.lines.length, 1);
  assert.match(log.lines[0], /\+3/);
  assert.match(tripLog(db).shore(), /1\/3.*Amber/);
  const fitted = { ...bank, profile: { ...bank.profile, lens: 2, pearls: 0 } };
  log.record(fitted, bank, {});
  assert.match(tripLog(db).shore(), /Tide compass/);
  assert.ok(!JSON.stringify([...store]).includes('"crew"'));
  const bad = {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  };
  assert.doesNotThrow(() => tripLog(bad).record(bank, s, {}));
});
test("hold swim follows the actual legs under both roofs, returns, and never interacts or alters progress", () => {
  for (const q of d.requests) {
    const { s, me, note } = trip();
    s.quest = s.next = q.id;
    s.beam = q.lens;
    const pos = me.pos;
    for (const way of ["take", "bank"]) {
      let n = 0;
      while (note().phase !== way && n++ < 650) {
        const o = note();
        assert.ok(o.hold, `${way} ${o.phase} ${me.pos}`);
        const u = strokeTo(me.pos, o.at, 0);
        assert.ok(Math.hypot(u.f, u.s, u.v) <= 1.001);
        me.pos = swim(d, me.pos, u, 0.05);
      }
      assert.equal(note().phase, way, `${q.item} ${way} ${me.pos}`);
      assert.ok(!note().hold);
      assert.equal(s.profile.pearls, 0);
      if (way === "take") {
        assert.ok(dist(q.at, me.pos) <= REACH && lineOpen(d, me.pos, q.at));
        assert.equal(s.carrier, null);
        s.carrier = s.you;
      } else assert.ok(atDock(d, me.pos));
    }
  }
});
test("alternate controls reject duplicate keys and reserved movement keys", () => {
  assert.deepEqual(
    extraKeys({
      interact: "KeyT",
      face: "KeyT",
      ping: "KeyW",
      other: "KeyX",
      guide: "KeyU",
    }),
    { interact: "KeyT", guide: "KeyU" },
  );
});

test("lost divers can put down side pins without erasing their finds or overriding urgent air", () => {
  const { s, guide, me, note } = trip();
  guide.sail("organ");
  assert.equal(note(), null);
  assert.equal(typeof guide.resumeStory, "function");
  guide.resumeStory(s);
  assert.equal(guide.song.pin, null);
  assert.equal(note().phase, "offer");
  guide.garden(s, "ember");
  me.pos = [2, -5, -4];
  me.air = 17;
  guide.resumeStory(s);
  assert.equal(guide.bloom.pin, null);
  assert.equal(note().phase, "air");
  me.air = 85;
  assert.equal(note().phase, "pier");
  guide.rescue(s, "saffron");
  guide.resumeStory(s);
  assert.equal(guide.nets.pin, null);
  assert.equal(s.profile.pearls, 0);
});
