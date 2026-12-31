import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, view, room } from '../core/play.js';
import { directory } from '../server/rooms.js';
// Saved after serving Pip a first-try stack and selecting Matcha on 1.9.0.
const previous = {
  version: 10,
  derby: { records: {}, flag: null },
  moon: { routes: {}, spirit: null },
  cafe: { book: { dawn: 2 }, awning: 'jade' },
  haven: {},
  rescues: [],
  rider: null,
  camp: { biscuits: 1, bakes: 0, bonds: {} },
  press: {},
  positions: {},
  dyes: ['classic'],
  dye: 'classic',
  tea: 0,
  warm: false,
  flights: 0,
  best: 0,
  lanterns: false,
  book: { best: {}, last: null, bait: false, claimed: [] },
  hat: 'none',
  hats: ['none'],
  stamps: [],
  inbox: [],
  hunts: 0,
  orders: 0,
  orderDay: 0,
  pass: 0,
  chowder: 0,
  day: 1,
  place: 'meadow',
  bag: {
    potato: 0,
    carrot: 1,
    berry: 0,
    mint: 0,
    corn: 0,
    wood: 0,
    reed: 0,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 0,
    conch: 0,
    pearl: 1,
    chowder: 0,
    taffy: 0,
    pie: 0,
    tea: 0,
    bun: 0,
    soup: 0,
  },
  built: [],
  shown: [],
  friends: [],
  pet: null,
  visited: ['meadow'],
  bite: 0,
  forage: 0,
  stats: { harvest: 2, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 100 }, null, null],
};
const blank = {
  rings: [],
  letters: [],
  lit: {},
  dragon: null,
  wing: 'dawn',
  gifts: {},
  dock: 'spire',
};
test('the v10 café and supplies survive takeoff; forged routes, equipment and missing fields fail closed', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: blank,
  });
  assert.deepEqual(fresh(0).air, blank);
  assert.deepEqual(restore(h), h);
  for (const air of [
    null,
    [],
    {},
    { ...blank, wing: 'nova' },
    { ...blank, dragon: 'reed' },
    { ...blank, lit: { reed: 5 } },
    { ...blank, gifts: { reed: 1 } },
    { ...blank, dock: 'reed' },
    { ...blank, rings: [0, 0] },
    { ...blank, rings: [18] },
    { ...blank, rings: [-1] },
  ])
    assert.throws(() => restore({ ...h, air }));
  assert.throws(() => restore({ ...h, dyes: [...h.dyes, 'horizon'] }));
  assert.throws(() => restore({ ...h, hats: [...h.hats, 'aviator'] }));
});

import { islands, ports, rings, wings } from '../content/sky.js';
import { suggest, optimal, allLit } from '../core/sun.js';
const start = () => room([fresh(0)]);
let now = 0;
const act = (s, type, data = {}, i = 0) => play(s, i, { type, ...data }, (now += 180), () => 0);
function fly(s, to, i = 0) {
  for (let n = 0; n < 64; n++) {
    const p = view(s, i).airship;
    const x = to.x - p.x,
      z = to.z - p.z,
      d = Math.hypot(x, z);
    if (d < 0.48) return s;
    s = act(
      s,
      'soar',
      { id: p.id, seq: p.seq + 1, steps: [[x / d, z / d, Math.min(150, (d * 1000) / p.speed)]] },
      i,
    );
  }
  throw Error('Could not reach ' + to.x);
}
const launch = (s, i = 0) => act(s, 'takeOff', {}, i);
function route(s, key, i = 0) {
  for (const [slot, r] of rings.entries())
    if (r.key === key && !s.homes[i].air.rings.includes(slot)) {
      s = fly(s, r, i);
      s = act(s, 'windCatch', { id: view(s, i).airship.id, slot }, i);
    }
  return fly(s, islands[key], i);
}
const dock = (s, key, i = 0) => act(s, 'tune', { key, id: view(s, i).airship.id }, i);
const note = (s, i = 0, slot) => {
  const { id, turn, key, mask } = view(s, i).airship.bell;
  return act(s, 'ringBell', { id, turn, slot: slot ?? suggest(key, mask) }, i);
};
function finish(s, i = 0) {
  for (let n = 0; n < 10; n++) {
    if (view(s, i).airship.result) return s;
    s = note(s, i);
  }
  throw Error('Beacon did not light');
}
const resume = (s, i = 0) => act(s, 'undock', { id: view(s, i).airship.id }, i);
test('takeoff and collection use real flight time, range and fresh packet numbers; no client can teleport or double a ring', () => {
  let s = launch(start());
  const p = view(s, 0).airship;
  assert.equal(p.x, 0);
  assert.equal(p.z, 0);
  assert.ok(p.speed >= 6);
  assert.throws(() => launch(s));
  assert.throws(() => act(s, 'windCatch', { id: p.id, slot: 0 }));
  assert.throws(() => dock(s, 'spire'));
  assert.throws(() => act(s, 'soar', { id: p.id, steps: [[1, 1, 201]], seq: 1 }));
  s = act(s, 'soar', { id: p.id, seq: 1, steps: [[1, 0, 100]], x: 15, z: 0 });
  assert.ok(view(s, 0).airship.x < 1);
  assert.throws(() => act(s, 'soar', { id: p.id, seq: 1, steps: [[1, 0, 100]] }));
  s = fly(s, islands.reed);
  assert.throws(() => dock(s, 'reed'));
  s = fly(s, rings[0]);
  s = act(s, 'windCatch', { id: p.id, slot: 0 });
  assert.equal(s.homes[0].bag.wood, 1);
  assert.throws(() => act(s, 'windCatch', { id: p.id, slot: 0 }));
  assert.deepEqual(restore(s.homes[0]).air.rings, [0]);
});

test('from a fresh shell: all 18 rings, six rescues, upgrade a personal best, finale, wear and reload', () => {
  let s = launch(start());
  const initial = view(s, 0).airship.speed;
  for (const [n, k] of ports.entries()) {
    s = dock(route(s, k), k);
    const before = view(s, 0).airship.bell;
    assert.ok(before);
    assert.throws(() =>
      act(s, 'soar', {
        id: view(s, 0).airship.id,
        seq: view(s, 0).airship.seq + 1,
        steps: [[1, 0, 10]],
      }),
    );
    if (!n) {
      s = note(s, 0, 2);
      s = note(s, 0, 2);
      assert.throws(() => act(s, 'ringBell', { id: before.id, turn: 0, slot: 0 }));
    }
    s = finish(s);
    assert.equal(s.homes[0].air.lit[k], optimal(k) + (n ? 0 : 2));
    assert.equal(s.homes[0].air.dock, k);
    if (!n) {
      const reward = s.homes[0].bag.pearl;
      assert.equal(s.homes[0].air.dragon, 'reed');
      s = finish(dock(resume(s), k));
      assert.equal(s.homes[0].bag.pearl, reward);
      assert.equal(s.homes[0].bag.silk, 1);
      assert.equal(s.homes[0].air.lit[k], optimal(k));
    }
    s = resume(s);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
    s = launch(room([restore(s.homes[0])]));
    assert.equal(view(s, 0).airship.x, islands[k].x);
  }
  assert.equal(s.homes[0].air.rings.length, 18);
  assert.ok(view(s, 0).airship.speed > initial);
  assert.throws(() => act(s, 'plumes', { id: 'prism' }));
  s = finish(dock(fly(s, islands.spire), 'spire'));
  assert.equal(s.homes[0].air.lit.spire, optimal('spire'));
  s = act(s, 'wear', { id: 'aviator' });
  s = act(s, 'dye', { id: 'horizon' });
  for (const id of Object.keys(wings).filter((id) => id !== 'paper')) s = act(s, 'plumes', { id });
  const h = restore(s.homes[0]);
  assert.equal(h.air.wing, 'prism');
  assert.equal(h.air.dock, 'spire');
  assert.equal(h.bag.silk, 7);
  assert.equal(h.bag.pearl, 17);
  assert.throws(() => restore({ ...h, air: { ...h.air, rings: [1] } }));
  assert.throws(() => restore({ ...h, air: { ...h.air, lit: { ...h.air.lit, spire: 1 } } }));
});
test('bond treats spend exactly once, make every loadout faster and never replace old pets', () => {
  let s = launch(start());
  assert.throws(() => act(s, 'dragon', { id: 'reed' }));
  assert.throws(() => act(s, 'wear', { id: 'aviator' }));
  s = resume(finish(dock(route(s, 'reed'), 'reed')));
  const baseline = view(s, 0).airship.speed;
  const feed = (s, id, stage) => act(s, 'tendDragon', { id, stage });
  assert.throws(() => feed(s, 'reed', 0));
  s = act(s, 'harvest', { slot: 1 });
  s = feed(s, 'reed', 0);
  assert.equal(s.homes[0].bag.carrot, 1);
  assert.throws(() => feed(s, 'reed', 0));
  assert.ok(view(s, 0).airship.speed > baseline);
  s = act(s, 'tame');
  s = feed(s, 'reed', 1);
  for (const id of ports) {
    if (id !== 'reed') s = resume(finish(dock(route(s, id), id)));
    s = act(s, 'dragon', { id });
    for (let n = s.homes[0].air.gifts[id] ?? 0; n < 3; n++) {
      s.homes[0].bag[islands[id].care[n][0]] = 1;
      s = feed(s, id, n);
    }
    assert.throws(() => feed(s, id, 3));
    assert.equal(restore(s.homes[0]).air.gifts[id], 3);
  }
  s = act(s, 'dye', { id: 'opalwing' });
  s = act(s, 'dragon', { id: null });
  assert.equal(restore(s.homes[0]).pet, 'meadow');
  assert.equal(s.homes[0].air.dragon, null);
});

function duo() {
  let s = act(room([fresh(0), fresh(0)]), 'bridge');
  for (const i of [0, 1]) s = dock(route(launch(s, i), 'reed', i), 'reed', i);
  return s;
}
test('a bridged pair sees one board, split inputs light both journals, a watcher does not get credit', () => {
  let s = duo();
  assert.ok(view(s, 0).airship.bell.joined);
  assert.equal(view(s, 1).airship.bell.id, view(s, 0).airship.bell.id);
  const starting = view(s, 0).airship.bell;
  assert.ok(!('by' in starting));
  assert.ok(!('air' in view(s, 1).peer));
  s = note(s, 1);
  assert.throws(() => act(s, 'ringBell', { id: starting.id, turn: starting.turn, slot: 8 }));
  s = note(s, 0);
  for (const i of [0, 1]) {
    assert.ok(view(s, i).airship.result.first);
    assert.equal(restore(s.homes[i]).air.dragon, 'reed');
  }
  const lone = finish(duo());
  assert.equal(lone.homes[1].bag.pearl, 0);
  assert.equal(view(lone, 1).airship.bell, null);
});
test('a stale bell cannot be pressed after a reset, a dropout or the next crew boarding', async () => {
  const { departSky } = await import('../core/sky.js');
  let s = note(duo());
  let b = view(s, 1).airship.bell;
  s = act(s, 'resetBell', { id: b.id, turn: b.turn }, 1);
  assert.equal(view(s, 0).airship.bell.moves, 0);
  assert.throws(() => act(s, 'ringBell', { id: b.id, turn: b.turn, slot: 1 }));
  s = note(s, 0);
  b = view(s, 1).airship.bell;
  s.homes.shift();
  departSky(s, 0);
  s.linked = false;
  assert.equal(view(s, 0).airship.bell.joined, false);
  assert.throws(() => act(s, 'ringBell', { id: b.id, turn: b.turn, slot: 8 }));
  s.homes.push(fresh(0));
  s = act(s, 'bridge');
  assert.equal(view(s, 1).airship, null);
  assert.throws(() =>
    act(s, 'ringBell', { id: b.id, turn: view(s, 0).airship.bell.turn, slot: 8 }, 1),
  );
  s = finish(s);
  assert.equal(s.homes[1].bag.pearl, 0);
  assert.equal(s.homes[0].bag.pearl, 2);
});
test('wing packets are budgeted by host time, never persist or leak a private journal, and a failed joint landing can be retried', () => {
  // Use a genuine previously visited checkpoint. Re-attempt the board for a missing par reward.
  let base = launch(start());
  base = dock(route(base, 'reed'), 'reed');
  base = finish(note(note(base, 0, 2), 0, 2));
  const snapshot = restore(base.homes[0]);
  let writes = 0,
    seen = {};
  const dir = directory({
    load: () => structuredClone(snapshot),
    save: (keys, homes) => {
      writes++;
      if (writes === 1) throw Error('busy');
      assert.deepEqual(keys, ['a', 'b']);
      for (const h of homes) assert.equal(restore(h).bag.silk, 1);
    },
  });
  const a = dir.join({ key: 'a', send: (x) => (seen.a = x) }),
    b = dir.join({ key: 'b', send: (x) => (seen.b = x) }, seen.a.room);
  for (const p of [a, b]) p.act({ type: 'takeOff' });
  const id = seen.a.airship.id;
  assert.equal(seen.a.airship.peer, null);
  a.act({ type: 'soar', id, seq: 1, steps: [[1, 0, 40]] });
  assert.equal(seen.a.kind, 'wind');
  assert.equal(seen.b.kind, 'state');
  assert.ok(!seen.a.home);
  assert.equal(writes, 0);
  a.act({ type: 'bridge' });
  assert.ok(seen.a.airship.peer);
  a.act({ type: 'tune', key: 'reed', id });
  b.act({ type: 'tune', key: 'reed', id: seen.b.airship.id });
  const playBell = (actor) => {
    const { id, turn, key, mask } = seen.b.airship.bell;
    actor.act({ type: 'ringBell', id, turn, slot: suggest(key, mask) });
  };
  playBell(a);
  assert.throws(() => playBell(b), /busy/);
  assert.equal(seen.a.home.bag.silk, 0);
  assert.equal(seen.b.airship.bell.moves, 1);
  playBell(b);
  assert.equal(writes, 2);
  a.leave();
  assert.equal(seen.b.home.bag.silk, 1);
  b.leave();
});

test('the six lost parcels are independent, physical finds. Each note unlocks a real pantry item only once', async () => {
  const { parcels } = await import('../content/lost.js');
  let s = launch(start());
  const id = view(s, 0).airship.id;
  assert.equal(Object.keys(parcels).length, 6);
  assert.throws(() => act(s, 'recover', { id, key: 'first' }));
  assert.throws(() => act(s, 'recover', { id, key: 'constructor' }));
  assert.throws(() => act(s, 'plumes', { id: 'paper' }));
  for (const [key, p] of Object.entries(parcels)) {
    assert.ok(rings.every((r) => Math.hypot(r.x - p.x, r.z - p.z) > 2));
    s = fly(s, p);
    const old = s.homes[0].bag[p.item];
    s = act(s, 'recover', { id, key });
    assert.throws(() => act(s, 'recover', { id, key }));
    assert.equal(restore(s.homes[0]).bag[p.item], old + 1);
  }
  s = act(s, 'plumes', { id: 'paper' });
  const h = restore(s.homes[0]);
  assert.equal(h.air.letters.length, 6);
  assert.equal(h.air.wing, 'paper');
  assert.throws(() => restore({ ...h, air: { ...h.air, letters: [] } }));
});
