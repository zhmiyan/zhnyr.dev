import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import * as rules from '../core/harvest.js';

test('new food combines effects on a pre-extension save; cap, count and discovery survive', () => {
  const old = JSON.stringify(rules.createPlayer(vale, 'Moss'));
  const book = structuredClone(vale);
  book.items.melon = {
    ...book.items.bellpear,
    name: 'Melon',
    effects: [
      { stat: 'hunger', amount: 5 },
      { stat: 'thirst', amount: 60 },
    ],
  };
  book.plants.green = { ...book.plants.bell, item: 'melon' };
  const spot = { x: 0, z: 6, kind: 'green' };
  const { player } = rules.forage(book, JSON.parse(old), spot, 0, 0);
  assert.ok(rules.eat, 'missing consumption');
  const next = rules.eat(book, player, 'melon').player;
  assert.deepEqual(next.stats, { ...player.stats, hunger: 53, thirst: 100 });
  assert.deepEqual(next.bag, {});
  assert.deepEqual(next.found, ['melon']);
  assert.equal(player.bag.melon, 1);
  for (const id of ['melon', 'constructor', '__proto__', 'missing'])
    assert.ok(rules.eat(book, next, id).error);
  assert.throws(() => rules.validate({ ...book, stats: {} }));
  assert.equal(rules.validate(book), book);
});

test('XP thresholds, collecting all fruits and gentle depletion', () => {
  assert.ok(rules.progress, 'missing progression');
  const skill = vale.skills.gathering;
  assert.equal(rules.progress(skill, 29).level, 1);
  assert.equal(rules.progress(skill, 30).level, 2);
  assert.equal(rules.progress(skill, 1e8).level, 100);
  let p = rules.createPlayer(vale, 'Lily');
  for (const kind of Object.keys(vale.plants))
    p = rules.forage(vale, p, { x: 1, z: 6, kind }, 0, 0).player;
  assert.ok(rules.crowned(vale, p));
  assert.ok(rules.crowned(vale, rules.eat(vale, p, 'sunberry').player));
  assert.deepEqual(rules.drain(vale, p, 1e6).stats, {
    hunger: 0,
    thirst: 0,
    sleep: 0,
    hp: 100,
    mp: 100,
  });
});
