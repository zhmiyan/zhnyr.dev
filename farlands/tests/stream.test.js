import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streamCache } from '../client/stream.js';
import { key } from '../world/terrain.js';

test('a seam oscillation never rebuilds the same strips of landscape; cache and per-frame work stay bounded', () => {
  assert.ok(streamCache, 'no chunk frame budget');
  const built = [],
    live = new Set();
  const cache = streamCache(
    (id) => {
      built.push(id);
      return { id };
    },
    (g, v) => (v ? live.add(g.id) : live.delete(g.id)),
    (g) => live.delete(g.id),
  );
  function frame(x, z) {
    const before = built.length;
    cache.visit({ x, z });
    assert.ok(built.length - before <= 1, 'at most one new landscape per frame');
    assert.ok(live.has(key(x, z)));
    assert.ok(cache.count() <= 28);
  }
  for (let i = 0; i < 32; i++) frame(0.1, 5);
  // Crossing x=0 must never pop trees 24 metres away inside the visible sky line.
  assert.ok(
    live.has('-2:0') && live.has('1:0'),
    'both sides of a seam should be dressed before crossing',
  );
  const beforeSeam = built.length;
  for (let i = 0; i < 32; i++) frame(-0.1, 5);
  assert.equal(built.length, beforeSeam);
  const baseline = built.length;
  for (let i = 0; i < 12; i++) frame(i % 2 ? 0.1 : -0.1, 5);
  assert.equal(built.length, baseline);
  for (let x = 1; x < 107; x++) frame(x, 5);
  frame(-102, -5);
  frame(0.1, 5);
});
