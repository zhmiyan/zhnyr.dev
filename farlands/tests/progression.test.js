import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { createPlayer, eat, forage } from '../core/harvest.js';
import { makeWorld, neighbors } from '../world/terrain.js';

test('a full stack leaves the bush ripe and eating at the cap spends nothing', () => {
  const p = createPlayer(vale, 'Robin');
  p.bag.sunberry = vale.items.sunberry.limit;
  p.stats.hunger = 100;
  assert.ok(eat(vale, p, 'sunberry').error);
  assert.ok(forage(vale, p, { kind: 'briar', ...p.pos }, 0, 0).error);
  assert.equal(p.bag.sunberry, vale.items.sunberry.limit);
  assert.equal(p.xp.gathering, undefined);
});

test('extending the authored trail does not erase existing seeded harvest sites', () => {
  const a = makeWorld(vale),
    before = a.sites.find((s) => s.id.startsWith('wild:'));
  const book = structuredClone(vale);
  book.trail.push(['new', 'dew', before.x + 1, before.z]);
  const b = makeWorld(book);
  assert.deepEqual(b.lookup.get(before.id), before);
  assert.ok(neighbors({ x: 0, z: 0 }, 2).every((k) => b.chunks.has(k)));
});
