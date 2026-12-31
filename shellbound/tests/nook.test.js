import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// Earned through the v2.0.0 engine: first sky beacon at par and Wild rose wings.
const previous = {
  version: 11,
  derby: { records: {}, flag: null },
  moon: { routes: {}, spirit: null },
  cafe: { book: {}, awning: 'poppy' },
  air: {
    rings: [0, 1, 2],
    letters: [],
    lit: { reed: 2 },
    dragon: 'reed',
    wing: 'rose',
    gifts: {},
    dock: 'reed',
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
    wood: 3,
    reed: 0,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 1,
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
  forage: 0,
  stats: { harvest: 0, fish: 0, ruins: 0 },
  beds: [{ id: 'potato', ready: 0 }, { id: 'carrot', ready: 0 }, null],
};
const blank = {
  owned: ['books', 'sofa', 'plant', 'lamp', 'plush'],
  layout: ['books', 'sofa', 'plant', 'lamp', null, 'plush'],
  theme: 'honey',
  night: true,
  stories: [],
  gifts: [],
  revision: 0,
};
const act = (s, type, data = {}, i = 0) => play(s, i, { type, ...data }, 200, () => 0);
test('v11 pilot keeps their dragon, checkpoint, rings and wings; reject bad objects, ghost furniture and locked paints', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: blank,
  });
  assert.deepEqual(fresh(0).nook, blank);
  assert.deepEqual(restore(h), h);
  for (const n of [
    null,
    {},
    [],
    { ...blank, layout: [] },
    { ...blank, layout: ['sofa', 'sofa', null, null, null, null] },
    { ...blank, layout: [null, null, 'tea', null, null, null] },
    { ...blank, theme: 'dusk' },
    { ...blank, owned: [] },
    { ...blank, stories: ['unknown'] },
    { ...blank, stories: ['read', 'read'] },
    { ...blank, gifts: ['constructor'] },
    { ...blank, revision: -1 },
  ])
    assert.throws(() => restore({ ...h, nook: n }));
  assert.throws(() => restore({ ...h, dyes: [...h.dyes, 'patchwork'] }));
});

import { pieces, scenes, themes, positions, starters } from '../content/nook.js';
const one = () => room([fresh(0)]);
const home = (s, type, data = {}, i = 0) =>
  act(s, type, { revision: s.homes[i].nook.revision, ...data }, i);
const put = (s, id, slot) => home(s, 'furnish', { id, slot });
test('tap a floor position to swap, pack without losing ownership, and reject old edits and duplicate spending', () => {
  let s = one();
  assert.throws(() => put(s, 'lamp', 7));
  assert.throws(() => put(s, 'tea', 1));
  assert.throws(() => home(s, 'makeInside', { id: 'tea' }));
  assert.throws(() => home(s, 'wallpaper', { id: 'milk' }));
  assert.throws(() => home(s, 'remember', { id: 'read' }));
  s = put(s, 'lamp', 5);
  assert.deepEqual(s.homes[0].nook.layout, ['books', 'sofa', 'plant', 'plush', null, 'lamp']);
  assert.throws(() => act(s, 'furnish', { id: 'sofa', slot: 3, revision: 0 }));
  s = home(s, 'remember', { id: 'read' });
  assert.throws(() => home(s, 'remember', { id: 'read' }));
  assert.equal(s.homes[0].bag.pearl, 1);
  s = home(s, 'wallpaper', { id: 'milk' });
  s = put(s, null, 5);
  assert.equal(s.homes[0].nook.layout[5], null);
  s = act(s, 'gather');
  s = home(s, 'makeInside', { id: 'tea' });
  assert.equal(s.homes[0].bag.wood, 0);
  assert.throws(() => home(s, 'makeInside', { id: 'tea' }));
  s = put(s, 'tea', 1);
  assert.ok(!s.homes[0].nook.layout.includes('sofa'));
  s = put(s, 'sofa', 4);
  assert.equal(restore(s.homes[0]).nook.theme, 'milk');
  assert.throws(() => put(s, 'plush', 3));
});
test('all eight evenings are reachable in any order, time and neighboring spots are checked, one tip per story', () => {
  let s = one();
  assert.equal(positions.length, 6);
  assert.equal(starters.length, 5);
  assert.equal(Object.keys(pieces).length, 16);
  const available = new Set();
  for (const [id, v] of Object.entries(pieces))
    if (v.cost) {
      for (const [k, n] of Object.entries(v.cost)) {
        assert.ok(k in s.homes[0].bag);
        s.homes[0].bag[k] += n;
      }
      s = home(s, 'makeInside', { id });
    }
  const place = (id, k) => {
    if (s.homes[0].nook.layout[k] !== id) s = put(s, id, k);
  };
  for (const [id, v] of Object.entries(scenes).reverse()) {
    const [a, b] = v.pair;
    available.add(a);
    available.add(b);
    place(a, 1);
    place(b, 4);
    assert.throws(() => home(s, 'remember', { id }));
    place(b, 2);
    if (v.night === s.homes[0].nook.night) s = home(s, 'lamplight');
    assert.throws(() => home(s, 'remember', { id }));
    s = home(s, 'lamplight');
    s = home(s, 'remember', { id });
    assert.deepEqual(restore(s.homes[0]), s.homes[0]);
  }
  assert.equal(available.size, 16);
  assert.equal(s.homes[0].bag.pearl, 8);
  assert.equal(s.homes[0].camp.biscuits, 8);
  for (const id in themes) if (id !== s.homes[0].nook.theme) s = home(s, 'wallpaper', { id });
  s = act(s, 'dye', { id: 'patchwork' });
  assert.equal(restore(s.homes[0]).dye, 'patchwork');
});

test('a current visitor can pose and give a keepsake but never rearrange the host, access hidden inventory or re-use a gift', () => {
  let s = room([fresh(0), fresh(0)]);
  assert.equal(view(s, 1).peer.nook, undefined);
  s = act(s, 'bridge');
  const bridge = s.bridgeId;
  assert.throws(() => act(s, 'mantel', { bridge, id: 'bunny' }, 1));
  s = act(s, 'cross', {}, 1);
  const model = view(s, 1).inside;
  assert.ok(model.guest);
  assert.deepEqual(model.layout, s.homes[0].nook.layout);
  for (const k of ['owned', 'stories', 'bag', 'revision']) assert.ok(!(k in model));
  for (const type of ['furnish', 'lamplight', 'wallpaper', 'remember', 'makeInside'])
    assert.throws(() => home(s, type, { id: 'lamp', slot: 4 }, 1));
  assert.throws(() => act(s, 'sitForPhoto', { pose: 'oops', bridge }, 1));
  s = act(s, 'sitForPhoto', { pose: 'wave', bridge }, 1);
  assert.deepEqual(view(s, 0).inside.poses, ['sit', 'wave']);
  assert.deepEqual(view(s, 1).inside.poses, ['sit', 'wave']);
  assert.throws(() => act(s, 'mantel', { bridge, id: 'bunny' }, 1));
  s = act(s, 'harvest', { slot: 1 }, 1);
  s = act(s, 'mantel', { bridge, id: 'bunny' }, 1);
  assert.equal(s.homes[1].bag.carrot, 1);
  assert.equal(s.homes[1].bag.pearl, 1);
  assert.equal(restore(s.homes[0]).nook.gifts[0], 'bunny');
  assert.throws(() => act(s, 'mantel', { bridge, id: 'bunny' }, 1));
  s = act(s, 'cross', {}, 1);
  assert.equal(view(s, 0).inside.poses[1], null);
  assert.throws(() => act(s, 'mantel', { bridge, id: 'berry' }, 1));
});
test('failed mantel writes are atomic, guest loss removes the pose, and a replacement has a different bridge', () => {
  const history = [],
    last = {};
  const store = {
    load: () => act(one(), 'harvest', { slot: 1 }).homes[0],
    save: (ids, homes) => {
      history.push({ ids, homes });
      if (history.length === 1) throw Error('busy');
    },
  };
  const d = directory(store),
    join = (key, id) => d.join({ key, send: (x) => (last[key] = x) }, id);
  const a = join('a'),
    b = join('b', last.a.room);
  b.act({ type: 'bridge' });
  const bridge = last.a.bridgeId;
  a.act({ type: 'cross' });
  a.act({ type: 'sitForPhoto', bridge, pose: 'doze' });
  const gift = { type: 'mantel', id: 'bunny', bridge };
  assert.equal(history.length, 0);
  assert.throws(() => a.act(gift), /busy/);
  assert.equal(last.a.home.bag.carrot, 2);
  assert.equal(last.b.inside.gifts.length, 0);
  a.act(gift);
  assert.deepEqual(history[1].ids, ['a', 'b']);
  assert.equal(history[1].homes[0].bag.carrot, 1);
  assert.equal(last.b.inside.poses[1], 'doze');
  a.leave();
  assert.deepEqual(last.b.inside.poses, ['sit', null]);
  const c = join('c', last.b.room);
  c.act({ type: 'bridge' });
  c.act({ type: 'cross' });
  assert.throws(() => c.act({ ...gift, id: 'pot' }), /bridge/i);
  assert.throws(() => c.act({ type: 'sitForPhoto', bridge, pose: 'wave' }));
  assert.equal(last.c.inside.poses[1], 'sit');
  c.leave();
  b.leave();
});
