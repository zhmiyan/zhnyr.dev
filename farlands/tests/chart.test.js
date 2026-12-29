import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { makeWorld } from '../world/terrain.js';
import {
  project,
  unproject,
  zoomAt,
  bounds,
  facing,
  framing,
  chart,
  notebook,
  forageState,
} from '../client/chart.js';
import { places, search, layout } from '../client/landmarks.js';
const world = makeWorld(vale),
  radius = vale.region.radius;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);
test('north matches W, left turn faces west, zoom holds the cursor at any aspect ratio', () => {
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    const view = { x: -5, z: 7, w, h, k: 8 };
    const pt = { x: -23.91, z: 11.4 },
      screen = project(view, pt),
      back = unproject(view, screen);
    near(back.x, pt.x);
    near(back.z, pt.z);
    const after = project(zoomAt(view, screen, 1.93, radius), pt);
    near(after.x, screen.x);
    near(after.y, screen.y);
    const fit = bounds({ ...view, x: 500, z: -500, k: 0 }, radius);
    assert.ok(fit.k > 0 && Math.abs(fit.x) <= radius && Math.abs(fit.z) <= radius);
  }
  near(facing(0).x, 0);
  near(facing(0).z, -1);
  near(facing(Math.PI / 2).x, -1);
  near(facing(-Math.PI / 2).x, 1);
});
test('the opening map never loses a traveler off the eastern edge of a narrow screen', () => {
  for (const [w, h] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [1366, 768],
  ])
    for (const pos of [vale.region.spawn, { x: 24, z: -4 }, { x: -14, z: -19 }, { x: 91, z: -2 }]) {
      const p = project(framing({ w, h }, pos, vale.region.radius), pos);
      assert.ok(
        p.x > w * 0.15 && p.x < w * 0.82 && p.y > h * 0.25 && p.y < h * 0.76,
        `${w}×${h}: ${p.x},${p.y}`,
      );
    }
});
test('every landmark resolves to the real interaction, including the two piers, lots and wild sites', () => {
  const index = chart(vale, world);
  for (const s of [...vale.stations, ...vale.workshop.lots, ...world.sites])
    assert.equal(index.get(s.id), s);
  assert.equal(index.get('reed').kind, 'pier');
  assert.equal(index.get('mill').z, -23);
  const p = { me: { pos: { x: 0, z: 6 } }, now: 100, delays: { brook: 3400 } };
  assert.equal(forageState(index.get('brook'), p), '4s');
  assert.equal(forageState(index.get('gate'), p), 'Ripe');
  assert.equal(forageState({ x: 0, z: 74 }, p), 'Out of range');
});
test('search links real names, common services, species, fruit, deeds and saved pins; packed markers expand as you zoom', () => {
  const index = chart(vale, world),
    p = {
      me: { pos: { x: 0, z: 6 } },
      plots: { alder: { mine: true, name: 'River' } },
      others: [],
      now: 100,
      delays: {},
    };
  const notes = notebook(index, 112, { getItem() {}, setItem() {} });
  notes.add({ x: 18, z: -14 }, 'Picnic');
  const all = places(vale, index, notes, p);
  for (const [term, id] of [
    ['bank', 'nell'],
    ['sleep', 'poppy'],
    ['moon koi', 'lily'],
    ['Mara', 'mara'],
    ['my home', 'alder'],
    ['willow', 'willow'],
    ['Picnic', 'pin:1'],
    ['sunberry', 'brook'],
  ])
    assert.ok(
      search(all, term, p.me.pos).some((x) => x.s.id === id),
      term,
    );
  for (const k of [1.9, 7, 10, 28, 38]) {
    const group = layout(
      all.filter((d) => d.tab !== 'forage'),
      { x: -7, z: -21, k, w: 1024, h: 780 },
    );
    for (const [i, a] of group.entries())
      for (const b of group.slice(i + 1))
        assert.ok(Math.abs(a.x - b.x) >= 44 || Math.abs(a.y - b.y) >= 44);
    if (k === 28)
      assert.ok(group.some((g) => g.members.length === 1 && g.members[0].s.id === 'mara'));
  }
});
test('private marks and a station survive reload, validate corrupt records and degrade without storage', () => {
  const ids = chart(vale, world);
  let saved;
  const store = {
    setItem(k, v) {
      assert.ok(k.startsWith('farlands:'));
      saved = v;
    },
    getItem() {
      return saved;
    },
  };
  const read = () => notebook(ids, radius, store);
  const a = read();
  assert.equal(a.add({ x: 200, z: 0 }, 'void'), null);
  const m = a.add({ x: -45, z: 2 }, '  Picnic  ');
  assert.equal(m.name, 'Picnic');
  a.follow(m.id);
  const b = read();
  assert.deepEqual(b.current(), m);
  b.remove(m.id);
  assert.equal(read().current(), undefined);
  b.follow('mara');
  assert.equal(read().current(), ids.get('mara'));
  b.follow('constructor');
  assert.equal(read().current(), undefined);
  saved = 'not-json';
  assert.deepEqual(read().marks(), []);
  saved = JSON.stringify({
    marks: [
      null,
      { id: 'mara', x: 3, z: 2, name: 'no' },
      { id: 'pin:1', x: 0, z: 1e4, name: 'bad' },
    ],
  });
  assert.deepEqual(read().marks(), []);
  const priv = notebook(ids, radius, {
    getItem() {
      throw Error();
    },
    setItem() {
      throw Error();
    },
  });
  const local = priv.add({ x: 0, z: 0 }, 'Base');
  priv.follow(local.id);
  assert.equal(priv.current().name, 'Base');
  assert.equal(priv.persistent(), false);
});
