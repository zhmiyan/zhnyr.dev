import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import * as rules from '../core/harvest.js';

test('a nearby ripe plant grants one item and its own mastery XP without mutating the input', () => {
  assert.equal(typeof rules.forage, 'function', 'missing gather transition');
  const start = rules.createPlayer(vale, 'Finch');
  const spot = { id: 'sample', x: 0, z: 5, kind: 'briar' };
  const picked = rules.forage(vale, start, spot, 0, 1000);
  assert.equal(picked.player.bag.sunberry, 1);
  assert.equal(picked.player.xp.gathering, 10);
  assert.equal(picked.until, 33000);
  assert.deepEqual(start.bag, {});
  assert.equal(rules.forage(vale, start, spot, picked.until, 1200).player, undefined);
  assert.equal(rules.forage(vale, start, { ...spot, x: 5 }, 0, 1200).player, undefined);
  assert.ok(rules.forage(vale, start, spot, picked.until, 33000).player);
});
