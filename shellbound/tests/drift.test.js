import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// v1.7.0 solo journal after Sprig earned the Daisy Dash pennant.
const previous = {
  version: 8,
  derby: {
    records: { meadow: { racer: 'sprig', plan: 'gsdggdd', other: 'dggdggg' } },
    flag: 'meadow',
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
  forage: 0,
  stats: { harvest: 0, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 0 }, { id: 'carrot', ready: 0 }, null],
};
const empty = { routes: {}, spirit: null };
test('v8 winners keep the earned flag, record and biscuit, with a blank star atlas', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: { book: {}, awning: 'poppy' },
    moon: empty,
  });
  assert.deepEqual(fresh(1).moon, empty);
  assert.deepEqual(restore(h), h);
  for (const moon of [
    null,
    [],
    { routes: [], spirit: null },
    { routes: {}, spirit: 'moth' },
    { routes: { ripple: 'NN' }, spirit: null },
    { routes: { oops: 'NESW' }, spirit: null },
    { routes: { ripple: 'NESWE' }, spirit: null },
  ])
    assert.throws(() => restore({ ...h, moon }));
  assert.throws(() => restore({ ...h, dyes: ['classic', 'drift'] }));
});

import { lakes, chart, spirits } from '../content/moon.js';
import { guide, castOff, limit } from '../core/pond.js';
const act = (s, i, type, data = {}) => play(s, i, { type, ...data }, 50, () => 0);
const join = (s, i = 0, id = 'ripple', pair = false) =>
  act(s, i, 'driftOut', { lake: id, pair, bridge: s.bridgeId, after: view(s, i).boat?.id ?? 0 });
const stroke = (s, dir, i = 0, type = 'paddle') => {
  const { id, turn } = view(s, i).boat;
  return act(s, i, type, { id, turn, dir });
};
const finish = (s, path) => [...path].reduce((s, d) => stroke(s, d), s);
test('undo restores loose starlight, stale pushes fail, finishing pays once and a shorter trip earns the par prize later', () => {
  let s = join(room([fresh(0)]));
  const old = view(s, 0).boat;
  assert.throws(() => stroke(s, 'oops'));
  assert.throws(() => join(s));
  s = stroke(s, 'N');
  s = stroke(s, null, 0, 'undoPaddle');
  assert.equal(view(s, 0).boat.path, '');
  assert.throws(() => act(s, 0, 'paddle', { id: old.id, turn: old.turn, dir: 'E' }));
  s = finish(s, 'NSNESW');
  let h = s.homes[0];
  assert.equal(h.bag.pearl, 1);
  assert.equal(h.bag.silk, 0);
  assert.equal(h.moon.spirit, 'moth');
  assert.throws(() => stroke(s, null, 0, 'undoPaddle'));
  assert.throws(() => stroke(s, 'N'));
  s = finish(join(s), 'NESW');
  s = finish(join(s), 'NSNESW');
  h = restore(s.homes[0]);
  assert.equal(h.bag.pearl, 1);
  assert.equal(h.bag.silk, 1);
  assert.equal(h.moon.routes.ripple, 'NESW');
  assert.throws(() => act(s, 0, 'skyFriend', { id: 'fox' }));
  s = act(s, 0, 'skyFriend', { id: null });
  assert.equal(restore(s.homes[0]).moon.spirit, null);
});

test('a full atlas crowns six floating spirits, two dyes have distinct goals, only the worn companion crosses the bridge', () => {
  let s = room([fresh(0), fresh(1)]);
  assert.equal(Object.keys(spirits).length, 6);
  assert.throws(() => act(s, 0, 'dye', { id: 'drift' }));
  for (const k of chart) {
    const lake = lakes[k];
    s = finish(join(s, 0, k), k === 'ripple' ? 'NSNESW' : guide(lake, castOff(lake)));
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
  assert.equal(s.homes[0].bag.pearl, 12);
  s = act(s, 0, 'dye', { id: 'drift' });
  assert.throws(() => act(s, 0, 'dye', { id: 'eclipse' }));
  for (const id of Object.keys(spirits)) {
    s = act(s, 0, 'skyFriend', { id });
    const guest = view(s, 1).peer;
    assert.deepEqual(guest.sky, { id, crown: true });
    assert.ok(!('moon' in guest));
  }
  s = finish(join(s), 'NESW');
  s = act(s, 0, 'dye', { id: 'eclipse' });
  assert.equal(restore(s.homes[0]).dye, 'eclipse');
  assert.equal(s.homes[0].bag.silk, 12);
});
test('at the stroke cap a traveler can rewind, restart or leave and open a new lake', () => {
  let s = finish(join(room([fresh(0)])), 'NS'.repeat(limit / 2));
  assert.throws(() => stroke(s, 'N'));
  s = stroke(s, null, 0, 'undoPaddle');
  s = stroke(s, null, 0, 'resetPond');
  assert.equal(view(s, 0).boat.path, '');
  s = stroke(s, null, 0, 'moor');
  assert.equal(view(s, 0).boat, null);
  assert.ok(join(s, 0, 'twin'));
  assert.throws(() => join(s, 0, 'constructor'));
});

const duo = () => act(room([fresh(0), fresh(1)]), 0, 'bridge');
test('a two-kitten boat needs a live invitation. Only the active paddler can steer; undo hands the oar back', () => {
  let s = duo();
  assert.throws(() => act(s, 0, 'driftOut', { after: 0, pair: true, lake: 'ripple', bridge: 0 }));
  s = join(s, 1, 'ripple', true);
  const id = view(s, 0).boat.id;
  assert.equal(view(s, 0).boat.invite, 'received');
  assert.throws(() => act(s, 1, 'boardBoat', { id }));
  assert.throws(() => stroke(s, 'N'));
  assert.throws(() => join(s, 0));
  s = act(s, 0, 'boardBoat', { id });
  assert.throws(() => act(s, 0, 'boardBoat', { id }));
  assert.throws(() => stroke(s, 'N', 0));
  s = stroke(s, 'N', 1);
  assert.equal(view(s, 0).boat.mine, true);
  s = stroke(s, null, 0, 'undoPaddle');
  assert.equal(view(s, 1).boat.mine, true);
  for (const [k, d] of [...'NESW'].entries()) s = stroke(s, d, 1 - (k % 2));
  for (const i of [1, 0]) assert.equal(view(s, i).boat.prize.pearl, 1);
  s = join(s, 0, 'mill');
  assert.throws(() => join(s, 1, 'mirror', true));
  s = join(s, 1, 'twin');
  assert.equal(view(s, 0).boat.lake, 'mill');
  assert.equal(view(s, 1).boat.lake, 'twin');
});
function caravan() {
  const last = {},
    saved = [],
    d = directory({
      load: () => fresh(0),
      save: (ids, homes) => {
        saved.push({ ids, homes });
        if (saved.length === 1) throw Error('busy');
      },
    });
  const add = (key, id) => d.join({ key, send: (v) => (last[key] = v) }, id);
  const a = add('a'),
    b = add('b', last.a.room);
  a.act({ type: 'bridge' });
  a.act({ type: 'driftOut', pair: true, lake: 'ripple', bridge: last.a.bridgeId, after: 0 });
  const id = last.a.boat.id;
  b.act({ type: 'boardBoat', id });
  return {
    a,
    b,
    id,
    add,
    last,
    saved,
    move: (who, dir) => who.act({ type: 'paddle', id, turn: last.b.boat.turn, dir }),
  };
}
test('two journals commit together, a failed landing is retryable without duplicate rewards', () => {
  const { a, b, id, saved, move, last } = caravan();
  move(a, 'N');
  move(b, 'E');
  move(a, 'S');
  assert.equal(saved.length, 0);
  assert.throws(() => move(b, 'W'), /busy/);
  assert.equal(last.a.home.bag.pearl, 0);
  assert.equal(last.b.boat.path, 'NES');
  move(b, 'W');
  assert.deepEqual(saved[1].ids, ['a', 'b']);
  for (const h of saved[1].homes) assert.equal(restore(h).moon.routes.ripple, 'NESW');
  assert.throws(() => move(b, 'W'));
  a.leave();
  assert.equal(last.b.boat.prize.silk, 1);
  b.leave();
});
test('an abandoned co-op boat becomes private to the survivor, never the next passenger', () => {
  const { a, b, id, add, move, last, saved } = caravan();
  move(a, 'N');
  move(b, 'E');
  a.leave();
  assert.equal(last.b.boat.pair, false);
  assert.equal(last.b.boat.mine, true);
  const c = add('c', last.b.room);
  assert.equal(last.c.boat, null);
  c.act({ type: 'bridge' });
  assert.throws(() => move(c, 'S'));
  assert.throws(() => c.act({ type: 'boardBoat', id }));
  move(b, 'S');
  assert.throws(() => move(b, 'W'), /busy/);
  move(b, 'W');
  assert.deepEqual(saved[1].ids, ['b']);
  assert.equal(last.c.home.bag.pearl, 0);
  assert.equal(last.b.home.bag.pearl, 1);
  c.leave();
  b.leave();
});

test('turning down an invitation or leaving mid-trip restores private play for each seat', () => {
  let s = join(duo(), 0, 'ripple', true);
  s = stroke(s, null, 1, 'moor');
  assert.equal(view(s, 0).boat, null);
  s = join(s, 1, 'ripple', true);
  s = act(s, 0, 'boardBoat', { id: s.ferry.id });
  s = stroke(s, 'N', 1);
  assert.throws(() => stroke(s, null, 1, 'resetPond'));
  s = stroke(s, null, 0, 'moor');
  assert.equal(view(s, 0).boat, null);
  assert.equal(view(s, 1).boat.path, 'N');
  assert.equal(view(s, 1).boat.mine, true);
  for (const d of 'ESW') s = stroke(s, d, 1);
  assert.equal(s.homes[1].bag.pearl, 1);
  assert.equal(s.homes[0].bag.pearl, 0);
});
