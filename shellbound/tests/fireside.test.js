import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { room, play, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// Captured in 1.3 after picking carrots, meeting Pip and earning a gold Sunbutton.
const old = {
  version: 4,
  press: { meadow: 8 },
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
    wood: 2,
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
  friends: ['meadow'],
  pet: 'meadow',
  visited: ['meadow'],
  bite: 0,
  forage: 0,
  stats: { harvest: 2, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 50 }, null, null],
};
test('a Wildflower journal opens in Fireside with Pip, press, and balances intact', () => {
  const h = restore(old);
  assert.deepEqual(h, {
    ...old,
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
    camp: { biscuits: 0, bakes: 0, bonds: {} },
  });
  assert.deepEqual(restore(h), h);
  for (const change of [
    { biscuits: -1 },
    { bakes: '1' },
    { bonds: null },
    { bonds: [] },
    { bonds: { constructor: { hearts: 1, day: 1 } } },
    { bonds: { meadow: { hearts: 1, day: 2 } } },
    { bonds: { meadow: { hearts: 17, day: 1 } } },
    { bonds: { lake: { hearts: 1, day: 1 } } },
  ])
    assert.throws(() => restore({ ...h, camp: { ...h.camp, ...change } }));
  assert.throws(() => restore({ ...h, camp: undefined }));
});

const go = (s, seat, type, data = {}, now = 1) => play(s, seat, { type, ...data }, now, () => 0);
const bake = (s = room([fresh(0)])) => go(s, 0, 'kindle', { after: s.oven?.id ?? 0 });
const turn = (s) => ({ id: s.oven.id, turn: s.oven.turn });
const add = (s, flavor, i = 0) => go(s, i, 'mix', { ...turn(s), flavor });
const select = (s, row) => row.reduce((next, k) => add(next, k), s);
const gold = ['oat', 'berry', 'milk'];
test('three different ingredients go into one taste; the recipe is private until the fifth miss or a win', () => {
  let s = bake();
  assert.equal('secret' in view(s, 0).oven, false);
  const stale = turn(s);
  s = add(s, 'oat');
  assert.throws(() => add(s, 'oat'));
  assert.throws(() => add(s, 'toString'));
  assert.throws(() => go(s, 0, 'mix', { ...stale, flavor: 'mint' }));
  s = select(s, ['milk', 'mint']);
  assert.deepEqual(view(s, 0).oven.rows[0].marks, ['right', 'move', 'out']);
  assert.equal(s.oven.dough.length, 0);
  assert.equal(s.homes[0].camp.biscuits, 0);
  s = select(s, gold);
  assert.deepEqual(s.homes[0].camp, { biscuits: 2, bakes: 1, bonds: {} });
  assert.equal(view(s, 0).oven.prize, 2);
  assert.equal(s.oven.end, 'won');
  assert.throws(() => add(s, 'oat'));
  assert.throws(() => go(s, 0, 'kindle', { after: 0 }));
  s = bake(s);
  for (let i = 0; i < 5; i++) s = select(s, ['berry', 'milk', 'oat']);
  assert.equal(s.oven.end, 'lost');
  assert.deepEqual(view(s, 0).oven.answer, gold);
  assert.equal(s.homes[0].camp.biscuits, 2);
  s = bake(s);
  for (let i = 0; i < 3; i++) s = select(s, ['oat', 'mint', 'berry']);
  s = select(s, gold);
  assert.equal(view(s, 0).oven.prize, 1);
  assert.equal(s.homes[0].camp.biscuits, 3);
});

test('only cooks with ingredients that survived Undo share the bake; shared rewards commit once', () => {
  let s = bake(room([fresh(1), fresh(1)]));
  assert.throws(() => add(s, 'milk', 1));
  s = go(s, 0, 'bridge');
  s = add(s, 'oat', 1);
  const before = turn(s);
  s = go(s, 1, 'scoop', before);
  assert.throws(() => go(s, 0, 'scoop', before));
  s = select(s, gold);
  assert.equal(view(s, 1).oven.prize, 0);
  assert.equal(s.homes[1].camp.biscuits, 0);
  s = bake(s);
  s = add(s, 'oat', 1);
  s = add(s, 'berry');
  const last = turn(s);
  s = add(s, 'milk', 1);
  assert.deepEqual(
    s.homes.map((h) => h.camp.biscuits),
    [5, 3],
  );
  assert.throws(() => go(s, 0, 'mix', { ...last, flavor: 'milk' }));
  assert.ok(!('camp' in view(s, 0).peer));
});
test('after departure the linked cook keeps the bowl, but the next neighbor cannot inherit credit', () => {
  let a, b, c;
  const saved = [];
  const server = directory(
    { load: () => fresh(0), save: (keys, homes) => saved.push([keys, homes]) },
    () => 0,
  );
  const host = server.join({ key: 'a', send: (v) => (a = v) });
  const guest = server.join({ key: 'b', send: (v) => (b = v) }, a.room);
  host.act({ type: 'bridge' });
  host.act({ type: 'kindle', after: 0 });
  host.act({ type: 'mix', flavor: 'oat', ...turn(a) });
  const oldToken = turn(b);
  host.leave();
  assert.equal(b.oven.owner, 0);
  assert.throws(() => guest.act({ type: 'mix', flavor: 'berry', ...oldToken }));
  const newcomer = server.join({ key: 'c', send: (v) => (c = v) }, b.room);
  guest.act({ type: 'bridge' });
  for (const flavor of gold.slice(1)) guest.act({ type: 'mix', flavor, ...turn(b) });
  assert.equal(b.oven.prize, 2);
  assert.equal(c.oven.prize, 0);
  assert.deepEqual(
    saved.map((x) => x[0]),
    [['b']],
  );
  guest.act({ type: 'kindle', after: b.oven.id });
  guest.act({ type: 'mix', flavor: 'oat', ...turn(b) });
  for (const flavor of gold.slice(1)) newcomer.act({ type: 'mix', flavor, ...turn(c) });
  assert.deepEqual(saved.at(-1)[0], ['b', 'c']);
  assert.equal(b.oven.prize, 3);
  assert.equal(c.oven.prize, 3);
});

test('a star biscuit tells one story per friend and travel day; Pip gets his charm and mastery', () => {
  let s = bake();
  s = select(s, gold);
  const snack = (id = 'meadow', day = s.homes[0].day) => go(s, 0, 'snack', { id, day });
  assert.throws(() => snack());
  s = go(s, 0, 'harvest', { slot: 1 });
  s = go(s, 0, 'tame');
  s = snack();
  assert.deepEqual(s.homes[0].camp.bonds.meadow, { hearts: 1, day: 1 });
  assert.throws(() => snack());
  assert.throws(() => snack('grove'));
  assert.equal(s.homes[0].camp.biscuits, 1);
  s = go(s, 0, 'harvest', { slot: 0 });
  s = go(s, 0, 'travel', { id: 'lake' });
  assert.throws(() => snack('meadow', 1));
  s = snack();
  assert.equal(s.homes[0].camp.bonds.meadow.hearts, 2);
  s = go(s, 0, 'plant', { id: 'berry', slot: 2 });
  s = go(s, 0, 'travel', { id: 'meadow' });
  assert.throws(() => snack());
  s = select(bake(s), gold);
  s = snack();
  assert.equal(s.homes[0].camp.bonds.meadow.hearts, 3);
  assert.throws(() => snack());
  assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  s = go(s, 0, 'harvest', { slot: 2 });
  assert.equal(s.homes[0].bag.berry, 4);
  s = go(s, 0, 'travel', { id: 'grove' });
  assert.throws(() => snack());
  assert.equal(s.homes[0].camp.biscuits, 1);
});

import { diaries } from '../content/fireside.js';
import { places } from '../content/world.js';
test('every bond has a complete story and only the called best friend upgrades an action', () => {
  assert.deepEqual(Object.keys(diaries), Object.keys(places));
  for (const [id, record] of Object.entries(diaries)) {
    assert.equal(new Set(record.pages).size, 3);
    const a = fresh(0),
      b = fresh(0);
    a.day = 4;
    a.pet = id;
    a.friends = [id];
    a.camp.bonds[id] = { day: 3, hearts: 3 };
    const s = room([a, b]);
    assert.equal(view(s, 1).peer.charm, true);
    assert.equal('camp' in view(s, 1).peer, false);
    assert.equal(go(s, 0, 'gather').homes[0].bag.wood, id === 'grove' ? 4 : 2);
    const cast = go(s, 0, 'cast');
    assert.equal(
      go(cast, 0, 'reel', {}, cast.homes[0].bite).homes[0].bag.fish,
      id === 'lake' ? 3 : 1,
    );
    assert.equal(go(s, 0, 'enter').ruin.light, id === 'peak' ? 9 : 7);
    a.bag.potato = a.bag.carrot = a.bag.wood = 1;
    assert.equal(go(s, 0, 'cook', { id: 'pie' }).homes[0].bag.pie, id === 'hollow' ? 3 : 1);
    assert.equal(go(s, 0, 'deliver', { id: 'meadow' }).homes[0].bag.pearl, id === 'cove' ? 4 : 2);
  }
});
