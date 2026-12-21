import test from "node:test";
import assert from "node:assert/strict";
import {
  district as d,
  clear,
  dist,
  lineOpen,
  RADIUS,
} from "../shared/world.js";
import { lantern, wildlife } from "../shared/lantern.js";
function store() {
  const data = new Map();
  return { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) };
}
const dive = (pos = d.dock) => ({
  id: "blue",
  phase: "dive",
  mode: "crew",
  you: 0,
  crew: [{ slot: 0, pos, air: 90, warp: 0 }],
  now: 5000,
  beam: 1,
  carrier: null,
});
const ping = (s, at, by = 0) => ({
  ...s,
  beacon: { at, by, until: s.now + 8000 },
});
test("an already-open tab takes over the latest calls, verse and companion before processing its first echo", () => {
  const db = store(),
    active = lantern(d, db),
    idle = lantern(d, db);
  const s = dive(active.song.well.at);
  for (const a of active.song.sites) {
    s.now += 3000;
    active.observe(ping(s, a.at));
  }
  for (let i = 0; i < 4; i++) {
    for (const n of active.song.sequence()) active.song.answer(s, n);
  }
  active.song.answer(s, active.song.sequence()[0]);
  active.observe(null);
  const later = { ...s, id: "next", now: s.now + 5000 };
  const event = idle.observe(ping(later, active.song.sites[0].at));
  assert.equal(
    event.recording,
    undefined,
    "replaying a call cannot erase the saved finale",
  );
  assert.equal(idle.song.next(), idle.song.well);
  assert.equal(idle.song.wins, 1);
  assert.equal(idle.song.coat, 0);
  assert.equal(idle.song.verse, 1);
  assert.equal(
    idle.song.step,
    0,
    "a partial phrase never travels between tabs",
  );
  assert.equal(idle.song.dress(-1), true);
  idle.observe(null);
  active.observe({ ...later, id: "return" });
  assert.equal(
    active.song.coat,
    -1,
    "latest choice sticks even with no more unlocks",
  );
  assert.equal(lantern(d, db).song.verse, 1);
});

test("a private tab with readable but unwritable saves does not roll back on the next dive", () => {
  const db = store(),
    { song } = lantern(d, db);
  song.record(song.sites[0].at);
  const locked = lantern(d, {
    getItem: db.getItem,
    setItem() {
      throw Error("storage is full");
    },
  });
  const s = dive(locked.song.well.at);
  locked.observe(s);
  for (const site of locked.song.sites.slice(1)) locked.song.record(site.at);
  for (const n of locked.song.sequence()) locked.song.answer(s, n);
  locked.observe(null);
  locked.observe({ ...s, id: "new-room" });
  assert.equal(locked.song.records.size, 3);
  assert.equal(locked.song.verse, 1);
  assert.equal(
    lantern(d, db).song.records.size,
    1,
    "the original disk entry was never replaced",
  );
});

test("a real crew echo gives both journals the same recording, even without a map pin", () => {
  const db = store(),
    g = lantern(d, db),
    b = lantern(d, store()),
    s = dive();
  assert.ok(g.song, "Whalesong expedition available");
  const site = g.song.sites[0];
  s.crew.push({ slot: 1, pos: site.at, air: 80, warp: 0 });
  g.observe(s);
  b.observe({ ...s, you: 1 });
  assert.equal(g.song.records.size, 0);
  const e = ping(s, site.at, 1);
  assert.equal(g.observe(e).recording, site);
  assert.equal(b.observe({ ...e, you: 1 }).recording, site);
  assert.equal(b.lead, null, "recording never hijacks the field guide");
  assert.equal(g.observe(e).recording, undefined);
  assert.equal(
    g.observe(ping({ ...s, now: 9000 }, site.at, 1)).recording,
    undefined,
  );
  assert.equal(g.song.records.size, 1);
  assert.deepEqual([...lantern(d, db).song.records], [site.id]);
  assert.equal(g.found.size, 0);
});
test("bearings advance on the selected echo, independent of recording order, air and quest detours", () => {
  const g = lantern(d, store()),
    s = dive();
  g.observe(s);
  const { sites, well } = g.song;
  for (const a of [...sites, well]) {
    assert.ok(clear(d, a.at));
    assert.ok(wildlife.every((b) => dist(a.at, b.at) > 6.4));
  }
  let pos = d.dock;
  for (const a of [...sites, well]) {
    assert.ok(lineOpen(d, pos, a.at, RADIUS));
    pos = a.at;
  }
  assert.equal(g.sail("well"), false);
  assert.equal(g.sail("missing"), false);
  assert.ok(g.sail(sites[0].id));
  assert.equal(g.target(s).label, sites[0].name);
  s.crew[0].pos = [0, -8, -1];
  s.crew[0].air = 15;
  assert.ok(g.target(s).air);
  s.crew[0].air = 80;
  s.quest = d.requests[0].id;
  assert.equal(g.target(s).label, d.requests[0].item);
  s.quest = null;
  const scan = (k) => {
    s.now += 5000;
    s.crew[0].pos = sites[k].at;
    g.observe(ping(s, sites[k].at));
  };
  scan(1);
  assert.equal(g.song.pin, sites[0]);
  scan(0);
  assert.equal(g.song.pin, sites[2]);
  scan(2);
  assert.equal(g.song.pin, well);
  assert.equal(g.target(s).label, well.name);
  g.track("ray");
  assert.equal(g.song.pin, null);
  g.sail("well");
  assert.equal(g.lead, null);
  g.observe(null);
  assert.equal(g.song.pin, null);
});
test("a blocked or expired beacon cannot record a part; a private browser can still explore", () => {
  const denied = {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  };
  const s = dive(),
    g = lantern(d, denied),
    site = g.song.sites[0],
    p = site.at.map((x, i) => (i === 2 ? x + 2 : x));
  const box = { at: [p[0], p[1], p[2] - 1], size: [4, 4, 0.2] };
  const blocked = lantern({ ...d, solids: [box] }, denied);
  blocked.observe(ping(s, p));
  assert.equal(blocked.song.records.size, 0);
  g.observe({ ...ping(s, p), now: s.now + 8500 });
  assert.equal(g.song.records.size, 0);
  g.observe(ping(s, p));
  assert.equal(g.song.records.size, 1);
});
test("answer three calls at the well: mistakes only reset this verse, proper completion earns a persistent calf; encores unlock coats", () => {
  const db = store(),
    g = lantern(d, db),
    song = g.song,
    s = dive(song.well.at);
  g.observe(s);
  assert.equal(song.canPlay(s), false);
  assert.equal(song.dress(0), false);
  for (const a of song.sites) {
    s.now += 5000;
    g.observe(ping(s, a.at, 1));
  }
  assert.equal(song.canPlay(s), true);
  assert.equal(song.canPlay({ ...s, quest: d.requests[0].id }), false);
  s.crew[0].air = 24;
  assert.equal(song.canPlay(s), false);
  s.crew[0].air = 90;
  assert.equal(song.canPlay(dive()), false);
  assert.equal(song.answer(dive(), 1), "away");
  const profile = { lens: 1, pearls: 3 };
  s.profile = profile;
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 3; i++) {
      assert.equal(song.verse, i);
      const seq = song.sequence();
      assert.ok(seq.length >= 3 + i + round);
      assert.equal(song.answer(s, seq[0]), "note");
      assert.equal(song.answer(s, (seq[1] % 3) + 1), "miss");
      assert.equal(song.step, 0);
      assert.equal(song.verse, i);
      let last;
      for (const n of seq) last = song.answer(s, n);
      assert.equal(last, i === 2 ? "finish" : "verse");
      assert.equal(lantern(d, db).song.verse, (i + 1) % 3);
    }
    assert.equal(song.wins, round + 1);
    assert.equal(song.coat, round);
    assert.equal(lantern(d, db).song.coat, round);
  }
  assert.equal(song.dress(-1), true);
  assert.equal(lantern(d, db).song.coat, -1);
  assert.equal(song.dress(1), true);
  assert.equal(song.dress(99), false);
  assert.equal(lantern(d, db).song.coat, 1);
  assert.deepEqual(s.profile, { lens: 1, pearls: 3 });
});
test("stale steps cannot cross boats; malformed cosmetic saves never unlock a reward or disturb previous field notes", () => {
  const db = store();
  db.setItem(
    "lantern-divers/whalesong-v1",
    JSON.stringify({ ids: ["bad"], wins: 3, coat: 1, verse: 40 }),
  );
  db.setItem(
    "lantern-divers/atlas-v1",
    JSON.stringify({ ids: ["ray"], best: 21000 }),
  );
  const g = lantern(d, db),
    song = g.song,
    s = dive(song.well.at);
  g.observe(s);
  assert.equal(song.coat, -1);
  assert.equal(song.wins, 0);
  assert.equal(song.verse, 0);
  for (const a of song.sites) {
    s.now += 5000;
    g.observe(ping(s, a.at, 1));
  }
  song.answer(s, song.sequence()[0]);
  assert.equal(song.step, 1);
  g.observe({ ...s, id: "red" });
  assert.equal(song.step, 0);
  const reloaded = lantern(d, db);
  assert.equal(reloaded.best, 21000);
  assert.ok(reloaded.found.has("ray"));
});
test("the concert requires a clear approach and a real source of restoring air", async () => {
  const { airSource } = await import("../shared/world.js");
  const g = lantern(d, store()),
    s = dive(),
    song = g.song;
  g.observe(s);
  for (const a of song.sites) {
    s.now += 5000;
    g.observe(ping(s, a.at, 1));
  }
  const [x, y, z] = song.well.at;
  assert.ok(
    airSource(d, song.well.at),
    "all three verses should be playable without spending air",
  );
  assert.equal(
    song.canPlay(dive([x, y - 2, z])),
    false,
    "no concert below the breathing zone",
  );
  assert.equal(song.canPlay(dive(song.well.at)), true);
  assert.equal(
    lineOpen(d, d.dock, song.well.at, RADIUS),
    true,
    "a returning diver should reach an encore directly from the dock",
  );
});

test("replaying a pinned instrument for a new buddy moves the course on without double credit", () => {
  const db = store(),
    veteran = lantern(d, db),
    partner = lantern(d, store());
  const [one, two] = veteran.song.sites;
  const s = dive(one.at);
  veteran.observe(ping(s, one.at));
  veteran.sail(one.id);
  partner.observe(s);
  const replay = ping({ ...s, now: s.now + 3000 }, one.at);
  assert.equal(veteran.observe(replay).recording, undefined);
  assert.equal(veteran.song.records.size, 1);
  assert.equal(
    veteran.song.pin,
    two,
    "a visited pin should not trap the compass",
  );
  assert.equal(
    partner.observe({
      ...replay,
      you: 1,
      crew: [...s.crew, { slot: 1, pos: d.dock, air: 100, warp: 0 }],
    }).recording,
    one,
  );
});
