import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
// A real 1.5.0 solo journey: gather, harvest both beds, rescue the Downs family and equip Purl.
const prior = {
  version: 6,
  rescues: ['meadow'],
  rider: 'purl',
  camp: {
    biscuits: 1,
    bakes: 0,
    bonds: {},
  },
  press: {},
  positions: {},
  dyes: ['classic'],
  dye: 'classic',
  tea: 0,
  warm: false,
  flights: 0,
  best: 0,
  lanterns: false,
  book: {
    best: {},
    last: null,
    bait: false,
    claimed: [],
  },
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
    potato: 2,
    carrot: 2,
    berry: 0,
    mint: 0,
    corn: 0,
    wood: 2,
    reed: 0,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 0,
    conch: 0,
    pearl: 2,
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
  forage: 18000,
  stats: {
    harvest: 4,
    fish: 0,
    ruins: 0,
  },
  beds: [null, null, null],
};
const act = (s, type, data = {}, seat = 0) => play(s, seat, { type, ...data }, 100, () => 0);
const start = () => room([restore(prior)]);
test('a v6 rescue migrates without charging or losing Purl; fresh homes have an empty haven', () => {
  const h = restore(prior);
  assert.deepEqual(h, {
    ...prior,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: { book: {}, awning: 'poppy' },
    moon: { routes: {}, spirit: null },
    derby: { records: {}, flag: null },
    haven: {},
  });
  assert.deepEqual(fresh(0).haven, {});
  assert.deepEqual(restore(h), h);
  assert.throws(() => restore({ ...h, haven: null }));
});

const place = 'meadow';
const moveIn = (s = start(), roof = 'cap') => act(s, 'settle', { place, roof });
test('only rescued families move in, the garden doesn’t use a deck slot and roofs can change freely', () => {
  for (const data of [
    { place: 'lake', roof: 'cap' },
    { place, roof: 'constructor' },
    { place: 'toString', roof: 'nut' },
  ])
    assert.throws(() => act(start(), 'settle', data));
  let s = moveIn();
  const h = s.homes[0];
  assert.deepEqual(h.haven.meadow, { roof: 'cap', wet: false, gifts: {} });
  assert.deepEqual(h.bag, prior.bag);
  assert.equal(h.rider, 'purl');
  assert.deepEqual(h.shown, []);
  assert.throws(() => moveIn(s));
  s = moveIn(s, 'nut');
  assert.equal(restore(s.homes[0]).haven.meadow.roof, 'nut');
  for (const haven of [
    { lake: h.haven.meadow },
    { bad: h.haven.meadow },
    [],
    { meadow: { ...h.haven.meadow, wet: 2 } },
    { meadow: { ...h.haven.meadow, roof: 'constructor' } },
  ])
    assert.throws(() => restore({ ...h, haven }));
});

test('each Dewpath starts dry, hints converge, and the server recomputes the full irrigated layout', async () => {
  const { channels, startTiles, turn, flow, hint } = await import('../core/dew.js');
  const { regions } = await import('../content/scouts.js');
  let s = room([fresh(0)]);
  for (const id of regions) {
    const board = channels(id),
      tiles = startTiles(id);
    assert.notEqual(flow(board, tiles).size, tiles.length);
    assert.ok([9, 16].includes(tiles.length));
    for (const bad of [
      null,
      [],
      tiles.slice(1),
      tiles,
      tiles.map(() => 15),
      [...tiles, 1],
      tiles.map(String),
      board.tiles.map((n) => n + 16),
    ])
      assert.throws(() => act(s, 'irrigate', { place: id, tiles: bad, solved: true }));
    for (let j = 0; j < tiles.length * 3; j++) {
      const ix = hint(board, tiles);
      if (ix === -1) break;
      tiles[ix] = turn(tiles[ix]);
    }
    assert.equal(flow(board, tiles).size, tiles.length);
    assert.deepEqual(tiles, board.tiles);
    s = act(s, 'irrigate', { place: id, tiles });
    assert.throws(() => act(s, 'irrigate', { place: id, tiles }));
    assert.equal(restore(s.homes[0]).haven[id].wet, true);
  }
  assert.equal(s.homes[0].bag.pearl, regions.length);
  assert.deepEqual(s.homes[0].rescues, []);
  s.homes[0].rescues = [place];
  s = moveIn(s);
  assert.equal(s.homes[0].haven.meadow.wet, true);
});

const water = (s, id = place) => act(s, 'irrigate', { place: id, tiles: channels(id).tiles });
import { channels } from '../core/dew.js';
import { fields, regions } from '../content/scouts.js';
const give = (s, id, seat = 0, bridge = null) => act(s, 'wish', { id, bridge }, seat);
test('three personal wishes and water light a cottage exactly once, regardless of order', () => {
  assert.throws(() => give(start(), 'pea'));
  assert.throws(() => act(start(), 'dye', { id: 'rosewater' }));
  for (const first of [false, true]) {
    let s = moveIn();
    if (first) s = water(s);
    for (const id of ['rosie', 'purl', 'pea']) {
      s = give(s, id);
      assert.throws(() => give(s, id));
    }
    if (!first) {
      assert.equal(s.homes[0].camp.biscuits, 1);
      s = water(s);
    }
    s = moveIn(s, 'bell');
    s = act(s, 'dye', { id: 'rosewater' });
    const h = restore(s.homes[0]);
    assert.deepEqual(h.haven.meadow, {
      roof: 'bell',
      wet: true,
      gifts: { pea: 'self', purl: 'self', rosie: 'self' },
    });
    assert.equal(h.bag.carrot, 1);
    assert.equal(h.bag.potato, 1);
    assert.equal(h.bag.wood, 1);
    assert.equal(h.camp.biscuits, 2);
    assert.equal(h.dye, 'rosewater');
    assert.throws(() => restore({ ...h, dyes: ['classic'], dye: 'classic' }));
    assert.throws(() => act(s, 'dye', { id: 'firefly' }));
    assert.throws(() => give(s, 'constructor'));
  }
});

test('the visiting neighbor sees only the garden and gives from their own bag on the current bridge', () => {
  let s = moveIn(room([restore(prior), fresh(0)]));
  s = act(s, 'bridge');
  const key = s.bridgeId;
  assert.equal(view(s, 1).guestGarden, null);
  assert.throws(() => give(s, 'pea', 1, key));
  s = act(s, 'cross', {}, 1);
  const v = view(s, 1);
  assert.deepEqual(v.guestGarden, s.homes[0].haven);
  assert.ok(!v.peer.bag && !v.peer.rescues);
  assert.throws(() => give(s, 'pea', 1, key));
  s = act(s, 'harvest', { slot: 0 }, 1);
  assert.throws(() => give(s, 'pea', 1, key + 1));
  assert.throws(() => give(s, 'pea', 1));
  s = give(s, 'pea', 1, key);
  assert.equal(s.homes[1].bag.potato, 1);
  assert.equal(s.homes[0].bag.potato, 2);
  assert.equal(restore(s.homes[0]).haven.meadow.gifts.pea, 'guest');
  assert.deepEqual(s.homes[1].haven, {});
  assert.throws(() => give(s, 'pea', 1, key));
  assert.throws(() => give(s, 'pea'));
  s = act(s, 'cross', {}, 1);
  assert.equal(view(s, 1).guestGarden, null);
  assert.throws(() => give(s, 'rosie', 1, key));
});

import { requests, paths } from '../content/haven.js';
import { items } from '../content/world.js';
test('all 18 unique wishes are attainable and the final family unlocks Firefly dusk', () => {
  let h = fresh(0);
  h.rescues = [...regions];
  h.dyes.push('aurora');
  assert.deepEqual(Object.keys(paths), regions);
  const all = regions.flatMap((k) => fields[k].babies.map((b) => b.id));
  assert.deepEqual(Object.keys(requests).sort(), all.toSorted());
  for (const { item } of Object.values(requests)) {
    assert.ok(Object.hasOwn(items, item));
    h.bag[item]++;
  }
  let s = room([h]);
  for (const id of regions) {
    const board = channels(id);
    assert.equal(board.tiles.filter((m) => [1, 2, 4, 8].includes(m)).length, 4);
    for (const line of paths[id].runs)
      for (let n = 1; n < line.length; n++) {
        let a = line[n - 1],
          b = line[n],
          k = board.size;
        assert.equal(
          Math.abs((a % k) - (b % k)) + Math.abs(Math.floor(a / k) - Math.floor(b / k)),
          1,
        );
      }
    s = water(s, id);
    s = act(s, 'settle', { place: id, roof: 'bell' });
    for (const b of fields[id].babies) s = give(s, b.id);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
  assert.equal(s.homes[0].camp.biscuits, regions.length);
  s = act(s, 'dye', { id: 'firefly' });
  assert.equal(restore(s.homes[0]).dye, 'firefly');
  for (const bad of [
    { pea: 1 },
    { constructor: 'self' },
    { boba: 'self' },
    { pea: 'other' },
    [],
    null,
  ])
    assert.throws(() =>
      restore({
        ...prior,
        version: 14,
        gem: fresh(0).gem,
        reef: fresh(0).reef,
        nook: fresh(0).nook,
        air: {
          rings: [],
          letters: [],
          lit: {},
          dragon: null,
          wing: 'dawn',
          gifts: {},
          dock: 'spire',
        },
        cafe: { book: {}, awning: 'poppy' },
        moon: { routes: {}, spirit: null },
        derby: { records: {}, flag: null },
        haven: { meadow: { wet: true, roof: 'bell', gifts: bad } },
      }),
    );
});
import { directory } from '../server/rooms.js';
test('a failed two-journal commit never spends a gift; a replacement must cross a new bridge', () => {
  let fails = true,
    record;
  const host = moveIn().homes[0],
    visitor = act(room([fresh(0)]), 'harvest', { slot: 0 }).homes[0];
  const dir = directory({
    load: (k) => structuredClone(k === 'a' ? host : visitor),
    save: (keys, homes) => {
      if (fails) throw Error('busy');
      record = { keys, homes };
    },
  });
  const msgs = {};
  const join = (key, id) =>
    dir.join(
      {
        key,
        send: (v) => {
          msgs[key] = v;
        },
      },
      id,
    );
  const a = join('a'),
    b = join('b', msgs.a.room);
  b.act({ type: 'bridge' });
  b.act({ type: 'cross' });
  const gift = { type: 'wish', id: 'pea', bridge: msgs.b.bridgeId };
  assert.throws(() => b.act(gift), /busy/);
  assert.equal(msgs.b.home.bag.potato, 2);
  assert.deepEqual(msgs.a.home.haven.meadow.gifts, {});
  b.leave();
  const c = join('c', msgs.a.room);
  c.act({ type: 'bridge' });
  c.act({ type: 'cross' });
  fails = false;
  assert.throws(() => c.act(gift));
  c.act({ ...gift, bridge: msgs.c.bridgeId });
  assert.deepEqual(record.keys, ['a', 'c']);
  assert.equal(record.homes[0].haven.meadow.gifts.pea, 'guest');
  assert.equal(record.homes[1].bag.potato, 1);
  a.leave();
  assert.equal(msgs.c.guestGarden, null);
  assert.equal(msgs.c.visiting[0], false);
  c.leave();
});
