import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { room, play, view } from '../core/play.js';
import { places } from '../content/world.js';
import { directory } from '../server/rooms.js';
// Taken from the 1.2 rules after a harvest, first visit, bench and cast.
const previous = {
  version: 3,
  positions: { bench: 'porch' },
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
  day: 2,
  place: 'lake',
  bag: {
    potato: 1,
    carrot: 0,
    berry: 0,
    mint: 0,
    corn: 0,
    wood: 0,
    reed: 1,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 0,
    conch: 0,
    pearl: 0,
    chowder: 0,
    taffy: 0,
    pie: 0,
    tea: 0,
    bun: 0,
    soup: 0,
  },
  built: ['bench'],
  shown: ['bench'],
  friends: [],
  pet: null,
  visited: ['meadow', 'lake'],
  bite: 2080,
  forage: 18020,
  stats: { harvest: 2, fish: 0, ruins: 0 },
  beds: [{ id: 'berry', ready: 20 }, { id: 'carrot', ready: 20 }, null],
};
test('a real Tidepost home keeps its entire village while getting an empty flower press', () => {
  const home = restore(previous);
  assert.deepEqual(home, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: { book: {}, awning: 'poppy' },
    moon: { routes: {}, spirit: null },
    derby: { records: {}, flag: null },
    haven: {},
    rescues: [],
    rider: null,
    press: {},
    camp: { biscuits: 0, bakes: 0, bonds: {} },
  });
  assert.deepEqual(restore(home), home);
  for (const press of [
    undefined,
    [],
    null,
    { lava: 9 },
    { meadow: 0 },
    { peak: 14 },
    { meadow: 25 },
    { lake: 12.5 },
  ])
    assert.throws(() => restore({ ...home, press }));
});

const act = (s, seat, type, args = {}) => play(s, seat, { type, ...args }, 100, () => 0);
const token = (s) => ({ id: s.walk.id, turn: s.walk.turn });
const step = (s, slot, seat = 0) => act(s, seat, 'stride', { ...token(s), slot });
const shortest = [15, 16, 11, 12, 7, 8, 3, 4];
const scenic = [15, 10, 11, 16, 17, 12, 7, 8, 3, 4];
const start = (s = room([fresh(0)])) => act(s, 0, 'walk', { place: 'meadow' });
test('one new flower yields two supplies, a later short path earns its pearl only once', () => {
  let s = start();
  assert.deepEqual(s.walk.path, [20]);
  for (const slot of scenic) s = step(s, slot);
  assert.equal(s.homes[0].bag.wood, 2);
  assert.equal(s.homes[0].bag.pearl, 0);
  assert.deepEqual(s.homes[0].press, { meadow: 10 });
  for (const path of [shortest, shortest, scenic]) {
    s = start(s);
    for (const slot of path) s = step(s, slot);
    assert.equal(s.homes[0].bag.wood, 2);
    assert.equal(s.homes[0].bag.pearl, 1);
    assert.deepEqual(restore(s.homes[0]).press, { meadow: 8 });
    assert.throws(() => step(s, 3));
    assert.throws(() => act(s, 0, 'retrace', token(s)));
  }
});

test('a turn token cannot be reused after a rewind, and neither rocks nor row wraps are steps', () => {
  let s = start();
  const t = token(s);
  for (const slot of [-1, 19, 4, 25, null, '15', [], 0, 16, 20]) assert.throws(() => step(s, slot));
  s = step(s, 15);
  s = act(s, 0, 'retrace', token(s));
  assert.throws(() => act(s, 0, 'stride', { ...t, slot: 15 }));
  assert.throws(() => start(s));
  assert.throws(() => act(s, 0, 'retrace', token(s)));
  for (const k of [15, 10, 5, 0, 1, 2, 3]) s = step(s, k);
  for (const slot of [2, 4]) assert.throws(() => step(s, slot));
  assert.throws(() => step(step(start(), 21), 20));
  assert.throws(() => step(step(step(start(), 21), 22), 17 + 1));
  assert.throws(() => step(step(step(step(start(), 21), 22), 23), 18));
});
test('an idle spectator, a rewound move and a replay receive nothing; linked contributors keep their own progress', () => {
  let s = start(room([fresh(0), fresh(0)]));
  assert.throws(() => step(s, 15, 1));
  s = act(s, 0, 'bridge');
  s = step(s, 15, 1);
  s = act(s, 0, 'retrace', token(s));
  for (const k of shortest) s = step(s, k);
  assert.equal(s.homes[1].bag.wood, 0);
  assert.equal(s.walk.end[1], null);
  s = start(s);
  for (const [i, k] of shortest.entries()) s = step(s, k, i % 2);
  assert.deepEqual(
    s.homes.map((h) => [h.bag.pearl, h.bag.wood]),
    [
      [1, 2],
      [1, 2],
    ],
  );
  assert.deepEqual(view(s, 0).peer.flowers, ['meadow']);
  assert.equal('press' in view(s, 0).peer, false);
});

test('the remaining neighbor can finish the walk without assigning past steps to a replacement', () => {
  let a, b, c;
  const server = directory({ load: () => fresh(0), save() {} }, () => 0);
  const host = server.join({ key: 'A', send: (v) => (a = v) });
  const guest = server.join({ key: 'B', send: (v) => (b = v) }, a.room);
  host.act({ type: 'bridge' });
  host.act({ type: 'walk', place: 'meadow' });
  guest.act({ type: 'stride', ...token(b), slot: 15 });
  host.act({ type: 'stride', ...token(a), slot: 16 });
  host.leave();
  assert.deepEqual(b.walk.by, [0, -1]);
  const other = server.join({ key: 'C', send: (v) => (c = v) }, b.room);
  guest.act({ type: 'bridge' });
  for (const k of shortest.slice(2)) guest.act({ type: 'stride', ...token(b), slot: k });
  assert.equal(b.home.bag.wood, 2);
  assert.equal(c.home.bag.wood, 0);
  assert.equal(c.walk.prize, null);
  guest.leave();
  other.leave();
  assert.equal(server.count(), 0);
});
test('a walk can be put away by its owner without losing any earned record or granting prizes', () => {
  let s = act(start(room([fresh(0), fresh(0)])), 0, 'bridge');
  s = step(s, 15, 1);
  assert.throws(() => act(s, 1, 'putAway', token(s)));
  const older = token(s);
  s = act(s, 0, 'putAway', older);
  assert.equal(s.walk, null);
  assert.deepEqual(s.homes[0], fresh(0));
  assert.throws(() => act(start(s), 0, 'putAway', older));
});

import { walks } from '../content/walks.js';
import * as rules from '../core/walk.js';
test('each authored walk has a legal gold route and a firefly can identify dead ends', () => {
  assert.equal(typeof rules.firefly, 'function');
  const blocked = [15, 10, 5, 0, 1, 2, 3, 8, 9, 14, 19, 24, 23, 22, 21].reduce(
    (s, k) => step(s, k),
    start(),
  );
  assert.equal(rules.firefly(blocked.walk), null);
  assert.deepEqual(Object.keys(walks).sort(), Object.keys(places).sort());
  const home = fresh(0);
  for (const [place, { rows, par }] of Object.entries(walks)) {
    const tiles = rows.join('');
    assert.equal(tiles.length, 25);
    assert.equal(tiles.split('*').length, 4);
    home.place = place;
    home.visited.push(place);
    let s = act(room([home]), 0, 'walk', { place });
    for (let i = 0; i < par; i++) s = step(s, rules.firefly(s.walk));
    assert.ok(s.walk.end);
    assert.equal(s.homes[0].press[place], par);
    assert.equal(s.homes[0].bag.pearl, 1);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
});
