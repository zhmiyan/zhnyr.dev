import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// A real v2.1 room after swapping the lamp, saving One more page, painting and making tea furniture.
const old = {
  version: 12,
  derby: { records: {}, flag: null },
  moon: { routes: {}, spirit: null },
  cafe: { book: {}, awning: 'poppy' },
  air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
  nook: {
    owned: ['books', 'sofa', 'plant', 'lamp', 'plush', 'tea'],
    layout: ['books', 'sofa', 'plant', 'plush', 'tea', 'lamp'],
    theme: 'milk',
    night: true,
    stories: ['read'],
    gifts: [],
    revision: 5,
  },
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
    carrot: 0,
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
  forage: 18200,
  stats: { harvest: 0, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 0 }, { id: 'carrot', ready: 0 }, null],
};
const reef = { logs: {}, school: [], water: 'sun', hull: 'honey' };
test('v12 room and scrapbook migrate unchanged; a locked hull, stowaway or fake log cannot be restored', () => {
  const h = restore(old);
  assert.deepEqual(h, { ...old, version: 14, gem: fresh(0).gem, reef });
  assert.deepEqual(fresh(0).reef, reef);
  assert.deepEqual(restore(h), h);
  for (const bad of [
    null,
    {},
    [],
    { ...reef, hull: 'jade' },
    { ...reef, school: ['peach'] },
    { ...reef, water: 'moon' },
    { ...reef, logs: { bay: { best: 0, relic: true } } },
    { ...reef, logs: { toString: { best: 15, relic: false } } },
  ])
    assert.throws(() => restore({ ...h, reef: bad }));
  for (const dye of ['reef', 'abyss'])
    assert.throws(() => restore({ ...h, dyes: [...h.dyes, dye] }));
});

import { reefs, animals, cols, rows, waters, hulls, refill } from '../content/reef.js';
import { plot, adjacent, sonar, swimmers } from '../core/tides.js';
test('every patrol avoids obstructions; all six dives have a sonar route for every rescue, relic and return', () => {
  const seen = new Set();
  for (const [key, r] of Object.entries(reefs)) {
    const positions = [r.start, ...r.rocks, r.chest, r.vent];
    assert.equal(new Set(positions).size, positions.length, key);
    for (const k of r.crew) {
      const a = animals[k];
      assert.ok(!seen.has(k));
      seen.add(k);
      assert.equal(a.trail.length, 4);
      for (const [i, t] of a.trail.entries()) {
        assert.ok(!positions.includes(t), key + ':' + k + ' at ' + t);
        assert.ok(adjacent(t, a.trail[(i + 1) % 4]));
      }
    }
    for (let i = 0; i < 4; i++) assert.equal(new Set(swimmers(r, i)).size, 3);
    const d = plot(r, []);
    const path = sonar(r, d);
    assert.ok(path, key);
    const win = plot(r, path);
    assert.equal(win.caught, 7);
    assert.ok(win.done && win.relic && win.air >= 0);
  }
  assert.equal(seen.size, 18);
  assert.deepEqual([...seen].sort(), Object.keys(animals).sort());
});
test('intercept on entry or after a beat, wait, no edge wraps, no refill farming and no gliding at zero', () => {
  const r = reefs.bay;
  assert.equal(adjacent(6, 7), false);
  assert.equal(adjacent(0, -1), false);
  assert.equal(adjacent(34, 35), false);
  assert.throws(() => plot(r, [2, 9, 16]));
  assert.throws(() => plot(r, [3.1]));
  assert.throws(() => plot(r, ['2']));
  assert.equal(plot(r, [2, 9]).caught, 1);
  assert.equal(plot(r, [2, 2, 2]).caught, 1);
  assert.equal(plot(r, [10, 17, 10, 17]).air, r.air - 4 + refill);
  const waits = Array(r.air).fill(3);
  assert.equal(plot(r, waits).air, 0);
  assert.equal(sonar(r, plot(r, waits)), null);
  assert.throws(() => plot(r, [...waits, 2]));
});

const solo = () => room([fresh(0)]);
const perform = (s, type, params = {}, who = 0) => play(s, who, { type, ...params }, 100, () => 0);
function open(s, key = 'bay', pair = false, i = 0) {
  const d = view(s, i).dive;
  return perform(s, 'submerge', { key, pair, bridge: s.bridgeId, after: d?.id ?? 0 }, i);
}
function move(s, type, to, i = 0) {
  const { id, turn } = view(s, i).dive;
  return perform(s, type, { id, turn, to }, i);
}
function steer(s, path) {
  for (const v of path) s = move(s, 'propel', v, view(s, 0).dive.mine ? 0 : 1);
  return s;
}
const route = (key) => sonar(reefs[key], plot(reefs[key], []));
test('empty tanks, recovery, stale steering and injected results pay nothing; sonar and undo never add a move', () => {
  let s = open(solo());
  const d = view(s, 0).dive;
  assert.ok(d.mine);
  assert.throws(() => open(s));
  assert.throws(() => move(s, 'propel', 34));
  s = move(s, 'echo');
  assert.equal(view(s, 0).dive.guide, route('bay')[0]);
  assert.equal(view(s, 0).dive.path.length, 0);
  s = move(s, 'propel', 2);
  assert.throws(() => perform(s, 'propel', { id: d.id, turn: 0, to: 9 }));
  s = move(s, 'rewindSub');
  assert.deepEqual(view(s, 0).dive.path, []);
  s = steer(s, Array(reefs.bay.air).fill(3));
  assert.throws(() => move(s, 'propel', 2));
  assert.deepEqual(s.homes[0].reef, reef);
  s = move(s, 'retrySub');
  s = perform(s, 'propel', {
    id: d.id,
    turn: view(s, 0).dive.turn,
    to: 2,
    prize: true,
    path: route('bay'),
  });
  assert.deepEqual(s.homes[0].reef, reef);
  s = move(s, 'surface');
  assert.equal(view(s, 0).dive, null);
  assert.throws(() => open(s, 'constructor'));
});
test('first dive, optional chest on replay and all six charts grant once, independent tank, water and hull restore', () => {
  let s = solo();
  for (const [type, id] of [
    ['tankMate', 'peach'],
    ['subPaint', 'jade'],
    ['aquascape', 'dusk'],
  ])
    assert.throws(() => perform(s, type, { id }));
  const simple = route('bay');
  const detour = [...simple.slice(0, 5), 21, 28, 29, 30, 31, 24, 25, 25, 25, 26, 25, 24, 17, 10, 3];
  assert.ok(plot(reefs.bay, detour).done);
  s = steer(open(s), detour);
  assert.equal(s.homes[0].bag.pearl, 1);
  assert.equal(s.homes[0].bag.silk, 0);
  assert.deepEqual(s.homes[0].reef.school, reefs.bay.crew);
  for (const key in reefs) {
    const p = route(key);
    s = steer(open(s, key), p);
    const v = view(s, 0).dive;
    assert.ok(v.prize);
    assert.throws(() => move(s, 'rewindSub'));
    assert.equal(s.homes[0].reef.logs[key].best, p.length);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
  s = steer(open(s), simple);
  assert.equal(s.homes[0].bag.pearl, 6);
  assert.equal(s.homes[0].bag.silk, 6);
  assert.deepEqual(view(s, 0).dive.prize, { pearl: 0, silk: 0, best: false });
  for (const id of ['reef', 'abyss']) s = perform(s, 'dye', { id });
  s = perform(s, 'subPaint', { id: 'prism' });
  s = perform(s, 'aquascape', { id: 'moon' });
  assert.throws(() => perform(s, 'tankMate', { id: 'polaris' }));
  s = perform(s, 'tankMate', { id: 'peach' });
  s = perform(s, 'tankMate', { id: 'polaris' });
  s = perform(s, 'spotlight', { id: 'polaris' });
  const h = restore(s.homes[0]);
  assert.equal(h.reef.school[0], 'polaris');
  assert.equal(h.reef.school.length, 5);
  assert.equal(h.reef.water, 'moon');
  assert.equal(h.reef.hull, 'prism');
  assert.equal(h.dye, 'abyss');
  assert.throws(() => restore({ ...h, reef: { ...h.reef, school: ['peach', 'peach'] } }));
  assert.throws(() => restore({ ...h, dyes: h.dyes.filter((k) => k !== 'reef') }));
});

test('two seats: accept on the current bridge, sonar from the back, pass on rescue, reject stale input and preserve solo departures', () => {
  let s = perform(room([fresh(0), fresh(0)]), 'bridge');
  assert.throws(() => perform(s, 'submerge', { key: 'bay', after: 0, pair: true, bridge: 0 }));
  s = open(s, 'bay', true, 1);
  assert.equal(view(s, 0).dive.invite, 'received');
  assert.throws(() => move(s, 'propel', 2, 1));
  assert.throws(() => move(s, 'boardSub', null, 1));
  s = move(s, 'boardSub');
  assert.ok(view(s, 1).dive.mine);
  assert.throws(() => move(s, 'propel', 2));
  s = move(s, 'echo');
  assert.equal(view(s, 1).dive.guide, 2);
  s = steer(s, [2, 9]);
  assert.ok(view(s, 0).dive.mine);
  s = move(s, 'rewindSub');
  assert.ok(view(s, 1).dive.mine);
  s = move(s, 'passWheel', null, 1);
  assert.ok(view(s, 0).dive.mine);
  const stale = view(s, 0).dive;
  const left = move(s, 'surface', null, 1);
  assert.equal(view(left, 1).dive, null);
  assert.ok(view(left, 0).dive.mine);
  assert.throws(() => perform(left, 'propel', { id: stale.id, turn: stale.turn, to: 9 }));
  const end = steer(left, route('bay').slice(1));
  assert.ok(end.homes[0].reef.logs.bay);
  assert.deepEqual(end.homes[1].reef, reef);
  s = steer(s, route('bay').slice(1));
  for (const i of [0, 1]) assert.equal(view(s, i).dive.prize.silk, 1);
  assert.equal(view(s, 0).peer.reef, undefined);
  s = perform(s, 'cross', {}, 1);
  assert.equal(view(s, 1).inside.swimmer, null);
  s.homes[0].nook.owned.push('tank');
  s = perform(s, 'furnish', { id: 'tank', slot: 4, revision: 0 });
  assert.equal(view(s, 1).inside.swimmer, 'peach');
});
test('two journals commit together or not at all, then only the surviving pilot can finish after host leaves', () => {
  const last = {},
    saves = [];
  let broken = true;
  const d = directory({
    load: () => fresh(0),
    save: (ids, h) => {
      if (broken) throw Error('busy');
      saves.push(ids);
      h.forEach((a) => assert.deepEqual(restore(a), a));
    },
  });
  const join = (key, id) => d.join({ key, send: (s) => (last[key] = s) }, id),
    a = join('one'),
    b = join('two', last.one.room);
  const pilot = () => (last.one.dive.mine ? a : b),
    step = (to) => {
      const { id, turn } = last.one.dive;
      pilot().act({ type: 'propel', id, turn, to });
    };
  a.act({ type: 'bridge' });
  for (const key of ['bay', 'ash']) {
    a.act({
      type: 'submerge',
      key,
      pair: true,
      bridge: last.one.bridgeId,
      after: last.one.dive?.id ?? 0,
    });
    b.act({ type: 'boardSub', id: last.one.dive.id, turn: 0 });
    const p = route(key);
    for (const x of p.slice(0, -1)) step(x);
    if (key === 'bay') {
      assert.throws(() => step(p.at(-1)), /busy/);
      assert.deepEqual(last.two.home.reef, reef);
      broken = false;
      step(p.at(-1));
      assert.deepEqual(saves, [['one', 'two']]);
    } else {
      const old = last.two.dive;
      a.leave();
      const c = join('three', last.two.room);
      assert.equal(last.three.dive, null);
      const { id, turn } = last.two.dive;
      assert.ok(turn > old.turn);
      assert.throws(() => c.act({ type: 'propel', id, turn, to: p.at(-1) }));
      b.act({ type: 'propel', id, turn, to: p.at(-1) });
      assert.ok(last.two.dive.prize);
      assert.deepEqual(last.three.home.reef, reef);
      assert.deepEqual(saves.at(-1), ['two']);
      c.leave();
      b.leave();
    }
  }
});
