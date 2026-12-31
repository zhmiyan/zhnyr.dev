import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// Real v9 first harvest and First Ripple at par, before the café existed.
const previous = {
  version: 9,
  derby: { records: {}, flag: null },
  moon: { routes: { ripple: 'NESW' }, spirit: 'moth' },
  haven: {},
  rescues: [],
  rider: null,
  camp: { biscuits: 0, bakes: 0, bonds: {} },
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
    carrot: 2,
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
    silk: 1,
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
  beds: [{ id: 'potato', ready: 0 }, null, null],
};
const blank = { book: {}, awning: 'poppy' };
test('new café leaf preserves a v9 par course and a ready pantry, never silently wipes a broken ledger', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: blank,
  });
  assert.deepEqual(fresh(0).cafe, blank);
  assert.deepEqual(restore(h), h);
  for (const cafe of [
    null,
    {},
    [],
    { ...blank, awning: 'night' },
    { ...blank, book: [] },
    { ...blank, book: { dawn: 3 } },
    { ...blank, book: { unknown: 1 } },
    { ...blank, book: { dawn: true } },
  ])
    assert.throws(() => restore({ ...h, cafe }));
  assert.throws(() => restore({ ...h, hats: ['none', 'chef'] }));
  assert.throws(() => restore({ ...h, dyes: ['classic', 'honeybell'] }));
});

import { menu, layers, awnings, tickets, pantry } from '../content/cafe.js';
import { regular } from '../core/guestbook.js';
const act = (s, type, data = {}, i = 0) => play(s, i, { type, ...data }, 800, () => 0);
const open = (s, k = 'dawn', team = false, i = 0) =>
  act(s, 'takeTicket', { ticket: k, team, after: view(s, i).tray?.id ?? 0, bridge: s.bridgeId }, i);
const doIt = (s, type, i = 0, data = {}) => {
  const { id, turn } = view(s, i).tray;
  return act(s, type, { id, turn, ...data }, i);
};
const set = (s, slot, choice, i = 0) => doIt(s, 'setLayer', i, { slot, choice });
const mix = (s, choices) => choices.reduce((s, x, i) => set(s, i, x), s);
const sell = (s, k) => doIt(doIt(mix(open(s, k), menu[k].recipe), 'tastePlate'), 'servePlate');
test('free tasting, corrections and a real harvest; serving consumes just one carrot even on duplicate input', () => {
  let s = open(room([fresh(0)]));
  assert.throws(() => open(s));
  assert.throws(() => set(s, 0, 'constructor'));
  assert.throws(() => set(s, 1, 'tart'));
  assert.throws(() => doIt(s, 'tastePlate'));
  s = mix(s, ['stack', 'dark', 'star']);
  s = doIt(s, 'tastePlate');
  assert.deepEqual(view(s, 0).tray.marks, [true, false, true]);
  assert.throws(() => doIt(s, 'servePlate'));
  const before = view(s, 0).tray;
  s = set(s, 1, 'gold');
  assert.throws(() => act(s, 'tastePlate', { id: before.id, turn: before.turn }));
  s = doIt(s, 'tastePlate');
  assert.throws(() => doIt(s, 'servePlate'), /Carrot/);
  assert.equal(s.homes[0].bag.pearl, 0);
  s = act(s, 'harvest', { slot: 1 });
  s = doIt(s, 'servePlate');
  assert.throws(() => doIt(s, 'servePlate'));
  assert.equal(s.homes[0].bag.carrot, 1);
  assert.equal(s.homes[0].bag.pearl, 1);
  assert.equal(s.homes[0].cafe.book.dawn, 1);
  s = sell(s, 'dawn');
  s = sell(s, 'dawn');
  const h = restore(s.homes[0]);
  assert.equal(h.bag.carrot, 1);
  assert.equal(h.bag.pearl, 1);
  assert.equal(h.camp.biscuits, 1);
  assert.equal(h.cafe.book.dawn, 2);
});

test('18 different requests. Six regulars boost their harvests, not other crops. Collect the chef cap, colors and both dyes', () => {
  let s = room([fresh(0), fresh(0)]);
  assert.equal(tickets.length, 18);
  assert.equal(new Set(tickets.map((k) => menu[k].recipe.join())).size, 18);
  assert.throws(() => act(s, 'wear', { id: 'chef' }));
  assert.throws(() => act(s, 'awning', { id: 'jade' }));
  assert.throws(() => act(s, 'dye', { id: 'truffle' }));
  const h = s.homes[0];
  for (const k of Object.values(pantry)) h.bag[k] = 3;
  h.built = ['tent'];
  h.positions.tent = 'west';
  for (const [j, k] of tickets.entries()) {
    s = sell(s, k);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
    if (j === 0) {
      s = act(s, 'awning', { id: 'jade' });
      assert.equal(view(s, 1).peer.awning, 'jade');
      assert.equal(view(s, 1).peer.cafe, undefined);
      assert.throws(() => act(s, 'awning', { id: 'sea' }));
    }
    if (j === 2) {
      s = act(s, 'wear', { id: 'chef' });
      assert.ok(regular(s.homes[0], 'carrot'));
      assert.ok(!regular(s.homes[0], 'potato'));
      const crops = act(act(s, 'harvest', { slot: 0 }), 'harvest', { slot: 1 }).homes[0];
      assert.equal(crops.bag.carrot, 3);
      assert.equal(crops.bag.potato, 5);
    }
  }
  for (const id of Object.keys(awnings)) s = act(s, 'awning', { id });
  for (const id of ['honeybell', 'truffle']) s = act(s, 'dye', { id });
  assert.equal(restore(s.homes[0]).dye, 'truffle');
  assert.equal(s.homes[0].bag.pearl, 36);
  assert.equal(s.homes[0].camp.biscuits, 18);
  s.homes[0].place = 'grove';
  s = act(s, 'gather');
  assert.equal(s.homes[0].bag.honey, 3);
});

const pair = () => act(room([fresh(0), fresh(0)]), 'bridge');
test('separate trays stay private; inviting needs the current bridge and both chefs must contribute', () => {
  let s = pair();
  assert.throws(() => act(s, 'takeTicket', { ticket: 'dawn', team: true, after: 0, bridge: 0 }));
  s = open(s);
  assert.equal(view(s, 1).tray, null);
  assert.throws(() => open(s, 'pond', true, 1));
  s = doIt(s, 'closeCafe');
  s = open(s, 'dawn', true, 1);
  const id = view(s, 0).tray.id;
  assert.equal(view(s, 0).tray.invite, 'received');
  assert.throws(() => act(s, 'helpCafe', { id }, 1));
  assert.throws(() => set(s, 0, 'stack'));
  s = act(s, 'helpCafe', { id });
  s = mix(s, menu.dawn.recipe);
  assert.throws(() => doIt(s, 'tastePlate'), /both/i);
  s = set(s, 1, 'dark', 1);
  s = set(s, 1, 'gold', 1);
  s = doIt(s, 'tastePlate');
  assert.throws(() => doIt(s, 'servePlate', 0));
  assert.throws(() => doIt(s, 'servePlate', 1), /Carrot/);
  s = act(s, 'harvest', { slot: 1 }, 1);
  s = doIt(s, 'servePlate', 1);
  assert.equal(s.homes[0].bag.carrot, 0);
  assert.equal(s.homes[1].bag.carrot, 1);
  for (const i of [0, 1]) {
    assert.equal(view(s, i).tray.prize.pearl, 1);
    assert.equal(restore(s.homes[i]).cafe.book.dawn, 2);
  }
});
function crew() {
  const seen = {},
    writes = [];
  const d = directory({
    load: () => restore(previous),
    save: (keys, homes) => {
      writes.push({ keys, homes });
      if (writes.length === 1) throw Error('retry');
    },
  });
  const join = (key, room) => d.join({ key, send: (v) => (seen[key] = v) }, room);
  const a = join('a'),
    b = join('b', seen.a.room);
  a.act({ type: 'bridge' });
  a.act({ type: 'takeTicket', team: true, after: 0, bridge: seen.a.bridgeId, ticket: 'dawn' });
  const id = seen.a.tray.id;
  b.act({ type: 'helpCafe', id });
  const go = (who, type, data) => who.act({ id, type, turn: seen.b.tray.turn, ...data });
  for (const [slot, choice] of menu.dawn.recipe.entries())
    go(slot === 1 ? b : a, 'setLayer', { slot, choice });
  go(b, 'tastePlate');
  return { a, b, id, join, writes, seen, go };
}
test('a failed joint order does not spend produce, duplicate tips or publish a receipt', () => {
  const { a, b, go, writes, seen } = crew();
  assert.equal(writes.length, 0);
  assert.throws(() => go(a, 'servePlate'), /retry/);
  assert.equal(seen.a.home.bag.carrot, 2);
  assert.equal(seen.b.tray.prize, null);
  go(a, 'servePlate');
  assert.deepEqual(writes[1].keys, ['a', 'b']);
  assert.throws(() => go(a, 'servePlate'));
  assert.equal(seen.a.home.bag.carrot, 1);
  assert.equal(seen.b.home.bag.carrot, 2);
  a.leave();
  assert.equal(seen.b.tray.prize.biscuit, 1);
  b.leave();
});
test('departing host leaves a private practice tray, not a free meal or a spot to inherit', () => {
  const { a, b, go, writes, seen, join, id } = crew();
  const old = seen.a.tray;
  a.leave();
  const c = join('c', seen.b.room);
  assert.equal(seen.c.tray, null);
  assert.ok(!seen.b.tray.team && seen.b.tray.host);
  c.act({ type: 'bridge' });
  assert.throws(() => c.act({ type: 'helpCafe', id }));
  assert.throws(() => b.act({ type: 'servePlate', id, turn: old.turn }));
  assert.throws(() => go(b, 'servePlate'), /retry/);
  go(b, 'servePlate');
  assert.deepEqual(writes[1].keys, ['b']);
  assert.equal(seen.b.home.bag.carrot, 1);
  assert.deepEqual(seen.c.home.cafe, blank);
  b.leave();
  c.leave();
});
