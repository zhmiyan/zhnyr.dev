import test from 'node:test';
import assert from 'node:assert/strict';
import * as k from '../core/kitchen.js';
import { vale } from '../content/vale.js';
import { createPlayer, validate, eat, drain } from '../core/harvest.js';

test('recipe quantities debit exact ingredients and produce lasting food plus cooking XP', () => {
  assert.ok(k.prepare, 'no recipe engine');
  const p = createPlayer(vale, 'Ash');
  p.bag = { sunberry: 3, dewplum: 2 };
  assert.equal(k.limit(vale, p, 'tea'), 2);
  for (const n of [-1, 0, 0.2, 3, Infinity, '1'])
    assert.ok(k.prepare(vale, p, 'tea', n, 'fire').error);
  for (const id of ['constructor', 'missing', '__proto__'])
    assert.ok(k.prepare(vale, p, id, 1, 'fire').error);
  const r = k.prepare(vale, p, 'tea', 2, 'fire');
  assert.deepEqual(p.bag, { sunberry: 3, dewplum: 2 });
  assert.deepEqual(r.player.bag, { sunberry: 1, tea: 2 });
  assert.equal(r.player.xp.cooking, 30);
  const food = eat(vale, r.player, 'tea').player;
  assert.equal(food.bag.tea, 1);
  assert.ok(food.stats.mp > p.stats.mp);
  assert.ok(food.stats.thirst > p.stats.thirst);
  assert.ok(k.prepare(vale, p, 'tea', 1, 'well').error);
});
test('a fourth recipe is data only; invalid catalog links fail at load', () => {
  const book = structuredClone(vale);
  assert.ok(book.recipes);
  book.recipes.autumn = { ...book.recipes.tea, needs: { bellpear: 2 }, output: 'tea', xp: 33 };
  validate(book);
  const p = createPlayer(book, 'Ash');
  p.bag = { bellpear: 4, tea: book.items.tea.limit - 1 };
  assert.equal(k.limit(book, p, 'autumn'), 1);
  assert.equal(k.prepare(book, p, 'autumn', 1, 'fire').player.xp.cooking, 33);
  book.recipes.autumn.needs.missing = 1;
  assert.throws(() => validate(book));
});
test('gentle vitals never kill; rest, sleep and food share capped effects', () => {
  const p = createPlayer(vale, 'Ash');
  assert.equal(Object.keys(p.stats).length, 5);
  const tired = drain(vale, p, 50000);
  assert.equal(tired.stats.sleep, 0);
  assert.ok(tired.stats.hp > 0);
  const slept = k.restore(vale, tired, vale.activities.sleep.effects);
  assert.equal(slept.stats.sleep, 100);
  assert.equal(slept.stats.hp, 100);
  assert.equal(slept.stats.mp, 100);
  assert.equal(slept.stats.thirst, 0);
});
