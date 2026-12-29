import assert from 'node:assert/strict';
import test from 'node:test';
import { vale as b } from '../content/vale.js';
import { createPlayer, eat, validate } from '../core/harvest.js';
import { prepare } from '../core/kitchen.js';
import { current, dress } from '../core/threads.js';
import { exchange, board } from '../core/market.js';
import { errand } from '../client/errands.js';
import * as fish from '../core/fishing.js';
const fresh = () => createPlayer(b, 'Minnow');
test('a landed fish becomes a raw ingredient, XP and a best length on an old save, without granting fruit discovery', () => {
  const p = fresh(),
    a = fish.land(b, p, 'sprat', 175);
  assert.deepEqual(p.bag, {});
  assert.equal(p.angles, undefined);
  assert.equal(a.player.bag.sprat, 1);
  assert.equal(a.player.xp.fishing, 15);
  assert.deepEqual(a.player.angles.sprat, { count: 1, best: 175 });
  assert.deepEqual(a.player.found, ['sprat']);
  assert.match(eat(b, a.player, 'sprat').error, /Cook/);
  const second = fish.land(b, a.player, 'sprat', 128);
  assert.deepEqual(second.player.angles.sprat, { count: 2, best: 175 });
  assert.equal(second.player.xp.fishing, 30);
  assert.match(second.message, /Reed hat/);
  const third = fish.land(b, second.player, 'sprat', 189);
  assert.equal(third.player.angles.sprat.best, 189);
  assert.ok(fish.land(b, p, 'sprat', 9999).error);
  assert.ok(fish.land(b, { ...p, bag: { sprat: 30 } }, 'sprat', 120).error);
});
test('catch to skillet to a funded ticket, with pier-aware directions, progression and a complete journal reward', () => {
  let p = fresh();
  const ware = (k, v) => dress(b, p, { name: p.name, look: { ...current(b, p), [k]: v } });
  assert.equal(errand(b, p, 'skewer', [], {}).target.id, 'reed');
  assert.ok(ware('hat', 'angler').error);
  assert.ok(ware('back', 'fin').error);
  p = fish.land(b, p, 'sprat', 132).player;
  assert.equal(errand(b, p, 'skewer', [], {}).recipe, 'smoke');
  const cooked = prepare(b, p, 'smoke', 1, 'fire');
  assert.equal(cooked.player.bag.skewer, 1);
  assert.equal(errand(b, cooked.player, 'skewer', [], {}).target.id, 'nell');
  const sold = exchange(
    b,
    cooked.player,
    {},
    { mode: 'deliver', key: 'skewer', n: 1, revision: 0, lot: 1 },
    100,
  );
  assert.equal(sold.player.ledger.copper, b.market.orders.skewer.price);
  assert.equal(sold.player.angles.sprat.best, 132);
  p = fish.land(b, p, 'perch', 232).player;
  assert.equal(ware('hat', 'angler').player.look.hat, 'angler');
  assert.ok(fish.land(b, p, 'koi', 600).error);
  assert.equal(errand(b, p, 'koi', [], {}).target.id, 'lily');
  p = fish.land(b, p, 'trout', 350).player;
  p = fish.land(b, p, 'trout', 420).player;
  p = fish.land(b, p, 'koi', 690).player;
  assert.equal(ware('back', 'fin').player.look.back, 'fin');
  assert.deepEqual(p.found, ['sprat', 'perch', 'trout', 'koi']);
});
test('a catalog-only catch uses the existing rules; invalid piers, durations, albums and raw references fail validation', () => {
  for (const change of [
    (f) => (f.species.sprat.pier = 'common'),
    (f) => (f.species.sprat.min = -4),
    (f) => (f.species.koi.pulls = 0),
    (f) => (f.species.koi.level = 200),
    (f) => (f.relaxed = 0),
    (f) => f.album.push('unknown'),
    (f) => delete f.species.sprat,
  ]) {
    const book = structuredClone(b);
    change(book.fishing);
    assert.throws(() => validate(book));
  }
  const extra = structuredClone(b);
  extra.items.dace = { ...extra.items.sprat, name: 'Rain dace' };
  extra.fishing.species.dace = { ...extra.fishing.species.sprat, xp: 9 };
  validate(extra);
  assert.equal(fish.land(extra, fresh(), 'dace', 155).player.xp.fishing, 9);
});
