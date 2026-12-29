import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { createPlayer, validate, eat } from '../core/harvest.js';
import { gardenOf, grow, phase, complete } from '../core/garden.js';
import { prepare } from '../core/kitchen.js';
import { lock } from '../core/threads.js';
const fresh = () => createPlayer(vale, 'Bloom');
function doIt(p, op, at, seed = 'radish', bed = 0) {
  return grow(vale, p, { op, bed, seed, rev: gardenOf(p).rev }, at);
}
test('a free seed becomes a visible plant; only watering changes its deadline and only a ripe harvest grants anything', () => {
  const a = fresh(),
    before = structuredClone(a);
  assert.deepEqual(gardenOf(a).beds, [null, null, null]);
  const b = doIt(a, 'sow', 1000).player;
  assert.deepEqual(a, before);
  const patch = b.farm.beds[0];
  assert.equal(phase(patch, 1000), 'Seed');
  assert.equal(phase(patch, 1000 + vale.garden.seeds.radish.ms / 2), 'Growing');
  assert.ok(doIt(b, 'sow', 1001).error);
  assert.ok(doIt(b, 'harvest', patch.due - 1).error);
  const c = doIt(b, 'water', 1002).player;
  const ripe = c.farm.beds[0];
  assert.equal(ripe.due, 1002 + Math.ceil((patch.due - 1002) / 2));
  assert.ok(doIt(c, 'water', 1003).error);
  assert.ok(doIt(c, 'harvest', ripe.due - 1).error);
  const d = doIt(c, 'harvest', ripe.due).player;
  assert.equal(d.bag.radish, 2);
  assert.equal(d.xp.farming, 15);
  assert.equal(d.farm.picked.radish, 1);
  assert.equal(d.farm.beds[0], null);
  assert.ok(doIt(d, 'harvest', ripe.due + 1).error);
  assert.equal(eat(vale, d, 'radish').player.bag.radish, 1);
  assert.equal(prepare(vale, d, 'pickle', 1, 'fire').player.bag.pickle, 1);
});
test('stale or malformed orders, locked seeds, full stacks and replants cannot lose a crop or change progress', () => {
  const a = fresh();
  for (const seed of ['constructor', null, {}, 'tomato', 'pumpkin', 'none'])
    assert.ok(doIt(a, 'sow', 0, seed).error);
  for (const bed of ['0', 3, -1, 0.5, null]) assert.ok(doIt(a, 'sow', 0, 'radish', bed).error);
  const b = doIt(a, 'sow', 1).player;
  assert.ok(grow(vale, b, { op: 'water', bed: 0, rev: 0 }, 3).error);
  const full = { ...b, bag: { radish: 29 } };
  assert.ok(doIt(full, 'harvest', 300000).error);
  assert.equal(phase(full.farm.beds[0], 300000), 'Ready');
  assert.deepEqual(full.xp, {});
  assert.ok(doIt(b, 'water', 300000).error);
  assert.equal(doIt(b, 'harvest', 300000).player.bag.radish, 2);
});
test('tomatoes fruit twice; pollination adds one vegetable once; mastery and collection unlock distinct clothing', () => {
  let p = fresh(),
    t = 1000;
  const hat = vale.threads.fields.hat.options.bloom,
    back = vale.threads.fields.back.options.bushel;
  assert.ok(lock(vale, p, hat));
  assert.ok(lock(vale, p, back));
  for (const k of ['radish', 'carrot', 'tomato', 'pumpkin']) {
    p = doIt(p, 'sow', t, k, 2).player;
    let rows = 0;
    while (p.farm.beds[2]) {
      const b = p.farm.beds[2];
      assert.equal(b.helped, false);
      const x = doIt(p, 'pollinate', t + 1, k, 2).player;
      assert.ok(doIt(x, 'pollinate', t + 2, k, 2).error);
      t = b.due + 1;
      p = doIt(x, 'harvest', t, k, 2).player;
      rows++;
      assert.equal(p.bag[k], rows * (1 + vale.garden.seeds[k].yield));
      assert.ok(rows <= 2);
    }
    if (k === 'carrot') assert.equal(lock(vale, p, hat), '');
    if (k === 'tomato') assert.equal(rows, 2);
  }
  assert.equal(lock(vale, p, back), '');
  assert.ok(complete(vale, p));
});
test('a content-only seed uses the same clocks and adding a new choice does not revoke a completed album', () => {
  const b = structuredClone(vale);
  b.items.turnip = { ...b.items.radish, name: 'Turnip' };
  b.garden.seeds.turnip = { ...b.garden.seeds.radish, ms: 20000, xp: 8 };
  validate(b);
  assert.equal(
    complete(b, { farm: { picked: { radish: 1, carrot: 1, tomato: 1, pumpkin: 1 } } }),
    true,
  );
  const x = grow(b, fresh(), { op: 'sow', bed: 1, rev: 0, seed: 'turnip' }, 50).player;
  assert.equal(grow(b, x, { op: 'harvest', bed: 1, rev: 1 }, 20050).player.bag.turnip, 2);
  for (const invalid of [
    { yield: 0 },
    { ms: -1000 },
    { level: 101 },
    { rounds: 77 },
    { xp: 0 },
    { form: 'bogus' },
  ]) {
    const bad = structuredClone(b);
    Object.assign(bad.garden.seeds.turnip, invalid);
    assert.throws(() => validate(bad), /garden/i, JSON.stringify(invalid));
  }
  const a = structuredClone(vale);
  a.garden.album.push('not-a-crop');
  assert.throws(() => validate(a), /garden/i);
});
