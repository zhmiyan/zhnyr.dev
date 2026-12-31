import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { room, view, play } from '../core/play.js';
import { directory } from '../server/rooms.js';
// v2.2.0 first successful Apricot Bay trip with featured Dot and Seafoam hull.
const previous = {
  version: 13,
  derby: { records: {}, flag: null },
  moon: { routes: {}, spirit: null },
  cafe: { book: {}, awning: 'poppy' },
  air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
  nook: {
    owned: ['books', 'sofa', 'plant', 'lamp', 'plush'],
    layout: ['books', 'sofa', 'plant', 'lamp', null, 'plush'],
    theme: 'honey',
    night: true,
    stories: [],
    gifts: [],
    revision: 0,
  },
  reef: {
    logs: { bay: { best: 16, relic: true } },
    school: ['dot', 'peach', 'nori'],
    water: 'sun',
    hull: 'jade',
  },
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
  stats: { harvest: 0, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 0 }, { id: 'carrot', ready: 0 }, null],
};
const blank = { records: {}, moth: null, jewels: [] };
test('migration preserves a v13 rescue trip, hull and tank, not unearned jewels, pets or dyes', () => {
  const h = restore(previous);
  assert.deepEqual(h, { ...previous, version: 14, gem: blank });
  assert.deepEqual(fresh(0).gem, blank);
  assert.deepEqual(restore(h), h);
  for (const g of [
    null,
    {},
    [],
    { ...blank, moth: 'mint' },
    { ...blank, jewels: ['mint'] },
    { ...blank, jewels: ['mint', 'mint', 'mint'] },
    { ...blank, records: { fern: 0 } },
    { ...blank, records: { constructor: 2 } },
  ])
    assert.throws(() => restore({ ...h, gem: g }));
  for (const dye of ['opaline', 'geode'])
    assert.throws(() => restore({ ...h, dyes: [...h.dyes, dye] }));
});

import { group, crack, begin, dig, advice, choices, side } from '../core/gemfall.js';
test('only orthogonal matching stones connect; gravity preserves original IDs and releases moths over emptied shafts', () => {
  const s = begin(['*rajsa', 'ajrsja', 'ajssja', 'ajjsja', 'arjsja', 'arjsja'].join(''));
  assert.deepEqual(group(s.tiles, 0), []);
  assert.deepEqual(group(s.tiles, 6), [6, 12, 18, 24, 30]);
  assert.ok(!group(s.tiles, 6).includes(5));
  assert.throws(() => crack(s, [1]));
  for (const slot of [null, '5', -1, 36, 1.6, {}, 'constructor'])
    assert.throws(() => crack(s, [slot]));
  const next = crack(s, [12]);
  assert.equal(next.left, 0);
  assert.equal(next.moves, 1);
  assert.equal(next.tiles[0], '.');
  assert.equal(s.left, 1);
  assert.equal(s.tiles[0], '*');
  assert.throws(() => crack(next, [5]));
  const path = crack(s, [25]);
  assert.equal(path.ids[31], 19);
  assert.equal(path.tiles[31], 'j');
  assert.equal(path.left, 1);
});
test('star beams chain through other stars but leave the moths intact; two picks settle together', () => {
  const s = begin(['*jsar*', 'aJjars', 'rjaars', 'ajrraj', 'srjaaj', 'rsjjRa'].join(''));
  const t = crack(s, [7]);
  assert.equal(t.bursts, 1);
  assert.equal(t.tiles[1], '.');
  assert.equal(t.left, 2);
  const a = crack(s, [7, 8]);
  assert.deepEqual(t, a);
  const b = crack(s, [7, 10]);
  assert.equal(b.moves, 2);
  assert.deepEqual(b, crack(s, [10, 7]));
  assert.throws(() => crack(s, [7, 10, 15]));
  const chain = crack(begin(s.tiles.replace('rsjjRa', 'rSjjRa')), [7]);
  assert.equal(chain.bursts, 3);
  assert.equal(chain.left, 2);
});

import { caves, families, shards } from '../content/grotto.js';
test('all 12 chambers have a shortest legal trail at par, two to each family', () => {
  assert.equal(Object.keys(caves).length, 12);
  for (const key in families)
    assert.equal(Object.values(caves).filter((c) => c.family === key).length, 2);
  for (const c of Object.values(caves)) {
    assert.equal(c.tiles.length, side * side);
    assert.ok([...c.tiles].every((t) => t === '*' || shards[t.toLowerCase()]));
    const s = begin(c.tiles);
    assert.ok(s.left >= 2);
    const path = advice(s);
    assert.equal(path?.length, c.par, c.name);
    const win = dig(
      c.tiles,
      path.map((i) => [i]),
    );
    assert.equal(win.left, 0);
    assert.equal(win.moves, c.par);
    assert.deepEqual(advice(win), []);
  }
});

const playAt = (s, type, fields = {}, i = 0) => play(s, i, { type, ...fields }, 50, () => 0);
const go = (s, key = 'fern', pair = false, i = 0) =>
  playAt(s, 'digIn', { key, pair, bridge: s.bridgeId, after: view(s, i).mine?.id ?? 0 }, i);
function hit(s, type, slot, i = 0) {
  const { id, turn } = view(s, i).mine;
  return playAt(s, type, { id, turn, slot }, i);
}
const solve = (s, key) =>
  advice(begin(caves[key].tiles)).reduce((s, slot) => hit(s, 'chip', slot), go(s, key));
test('only a settled win pays; undo is exact, a score can be improved and repeated rewards cannot be farmed', () => {
  let s = go(room([fresh(0)]));
  const first = view(s, 0).mine;
  assert.equal(first.key, 'fern');
  assert.throws(() => go(s));
  assert.throws(() => hit(s, 'chip', 1));
  s = hit(s, 'chip', 7);
  assert.deepEqual(s.homes[0].gem, blank);
  assert.throws(() => playAt(s, 'chip', { id: first.id, turn: 0, slot: 10 }));
  s = hit(s, 'rewindGem');
  assert.deepEqual(view(s, 0).mine.path, []);
  s = hit(s, 'chip', 7);
  s = hit(s, 'resetGem');
  assert.equal(view(s, 0).mine.path.length, 0);
  for (const n of [2, 7, 10]) s = hit(s, 'chip', n);
  assert.equal(s.homes[0].bag.pearl, 1);
  assert.equal(s.homes[0].bag.opal, 0);
  assert.equal(s.homes[0].gem.records.fern, 3);
  assert.throws(() => hit(s, 'rewindGem'));
  s = solve(s, 'fern');
  assert.equal(s.homes[0].gem.records.fern, 2);
  assert.equal(s.homes[0].bag.opal, 1);
  assert.equal(s.homes[0].gem.moth, 'mint');
  const h = structuredClone(s.homes[0]);
  s = solve(s, 'fern');
  assert.deepEqual(s.homes[0], h);
});
test('six companions, three independent gem sockets, two secret dyes and no private log in the crossing view', () => {
  let s = room([fresh(0), fresh(0)]);
  assert.throws(() => playAt(s, 'setStones', { jewels: ['mint', 'mint', 'mint'] }));
  assert.throws(() => playAt(s, 'glimmer', { id: 'mint' }));
  for (const key in caves) {
    s = solve(s, key);
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
  for (const id in families) s = playAt(s, 'glimmer', { id });
  for (const id of ['geode', 'opaline']) s = playAt(s, 'dye', { id });
  for (const jewels of [
    [null, null, null],
    ['mint', 'rose'],
    ['mint', '__proto__', 'mint'],
    42,
    {},
  ])
    assert.throws(() => playAt(s, 'setStones', { jewels }));
  const jewels = ['rose', 'ice', 'pearl'];
  s = playAt(s, 'setStones', { jewels });
  const h = restore(s.homes[0]);
  assert.equal(h.bag.pearl, 12);
  assert.equal(h.bag.opal, 12);
  assert.deepEqual(h.gem.jewels, jewels);
  const peer = view(s, 1).peer;
  assert.deepEqual(peer.glow.jewels, jewels);
  assert.ok(peer.glow.spotted);
  assert.equal(peer.gem, undefined);
  assert.equal(peer.glow.records, undefined);
  s = playAt(s, 'bridge');
  s = playAt(s, 'cross', {}, 1);
  assert.equal(view(s, 1).inside.glow.moth, 'pearl');
  s = playAt(s, 'setStones', { jewels: [] });
  s = playAt(s, 'glimmer', { id: null });
  assert.deepEqual(view(s, 1).peer.glow, { moth: null, spotted: false, jewels: [] });
});

test('invitation needs the current bridge, partner consent, stale turns rejected; two picks on one seam cost only one stroke', () => {
  let s = playAt(room([fresh(0), fresh(0)]), 'bridge');
  assert.throws(() => playAt(s, 'digIn', { key: 'fern', after: 0, bridge: 0, pair: true }));
  s = go(s, 'fern', true, 1);
  assert.equal(view(s, 0).mine.invite, 'received');
  assert.throws(() => hit(s, 'chip', 7));
  assert.throws(() => hit(s, 'joinMine', null, 1));
  s = hit(s, 'joinMine');
  const old = view(s, 0).mine;
  s = hit(s, 'chip', 13, 1);
  assert.equal(view(s, 0).mine.partner, 7);
  assert.equal(view(s, 1).mine.held, 7);
  assert.throws(() => hit(s, 'chip', 10, 1));
  assert.throws(() => hit(s, 'resetGem'));
  assert.throws(() => hit(s, 'unpick'));
  s = hit(s, 'unpick', null, 1);
  assert.throws(() => playAt(s, 'chip', { id: old.id, turn: old.turn, slot: 10 }));
  s = hit(s, 'chip', 7);
  s = hit(s, 'chip', 13, 1);
  assert.equal(view(s, 0).mine.path.length, 1);
  s = hit(s, 'chip', 10, 1);
  s = hit(s, 'chip', 10);
  assert.equal(view(s, 0).mine.prize.moves, 2);
  assert.equal(view(s, 1).mine.prize.opal, 1);
  assert.throws(() => hit(s, 'chip', 7));
});
test('pair confirms two distinct clusters in a single fall, atomic retry, survivor keeps the settled tape without a stale pick', () => {
  const last = {},
    saves = [];
  let busy = true;
  const d = directory({
    load: () => fresh(0),
    save: (ids, h) => {
      if (busy) throw Error('busy');
      saves.push(ids);
      h.forEach((v) => assert.deepEqual(restore(v), v));
    },
  });
  const join = (key, id) => d.join({ key, send: (s) => (last[key] = s) }, id),
    a = join('a'),
    b = join('b', last.a.room);
  const action = (player, type, slot) => {
    const { id, turn } = last.b.mine;
    player.act({ type, id, turn, slot });
  };
  a.act({ type: 'bridge' });
  a.act({ type: 'digIn', key: 'fern', pair: true, after: 0, bridge: last.a.bridgeId });
  action(b, 'joinMine');
  action(b, 'chip', 7);
  assert.throws(() => action(a, 'chip', 10), /busy/);
  assert.equal(last.b.mine.held, 7);
  assert.deepEqual(last.a.home.gem, blank);
  busy = false;
  action(a, 'chip', 10);
  assert.deepEqual(saves, [['a', 'b']]);
  assert.equal(last.a.mine.prize.moves, 2);
  assert.equal(last.b.mine.path.length, 1);
  b.act({ type: 'digIn', key: 'dew', pair: true, after: last.b.mine.id, bridge: last.b.bridgeId });
  action(a, 'joinMine');
  action(a, 'chip', 25);
  action(b, 'chip', 25);
  action(b, 'chip', 13);
  const prev = last.b.mine;
  a.leave();
  assert.equal(last.b.mine.held, null);
  assert.equal(last.b.mine.path.length, 1);
  assert.ok(!last.b.mine.pair);
  const c = join('c', last.b.room);
  assert.equal(last.c.mine, null);
  assert.throws(() => b.act({ type: 'chip', id: prev.id, turn: prev.turn, slot: 15 }));
  action(b, 'chip', 13);
  action(b, 'chip', 15);
  assert.equal(last.b.mine.prize.opal, 1);
  assert.deepEqual(saves.at(-1), ['b']);
  assert.deepEqual(last.c.home.gem, blank);
  b.leave();
  c.leave();
});
