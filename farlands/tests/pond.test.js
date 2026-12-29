import assert from 'node:assert/strict';
import test from 'node:test';
import { vale } from '../content/vale.js';
import { makeWorld, height, key } from '../world/terrain.js';
import { integrate } from '../core/walk.js';
import { castingSpot, onDeck, shore, ground } from '../world/pond.js';
import { pond, piers } from '../content/stillwater.js';
test('both decks remain walkable, water blocks travel and a returning guest can recover dry across a seam', () => {
  const w = makeWorld(vale);
  assert.notEqual(key(pond.x - 6, pond.z), key(pond.x + 6, pond.z));
  assert.ok(w.sites.every((p) => shore(p.x, p.z) > 1.5));
  assert.ok(!w.canStand(pond.x, pond.z));
  const back = w.recover(pond);
  assert.ok(w.canStand(back.x, back.z));
  assert.ok(onDeck(back.x, back.z));
  for (const pier of piers) {
    const { x, z, dx, dz } = pier;
    assert.ok(w.canStand(x, z));
    assert.ok(castingSpot(pier, pier));
    assert.ok(!castingSpot({ x: x + dz * 2, z: z + dx * 2 }, pier));
    assert.ok(height(x, z) > pond.water);
    assert.ok(ground(x, z) < pond.water);
    const from = { x: x - dx * 3.9, z: z - dz * 3.9 };
    const end = integrate(w, from, [[dx, dz, 2400]], 2400).pos;
    assert.ok(castingSpot(end, pier));
    assert.ok(shore(end.x, end.z) < -2);
    assert.ok(!w.canStand(end.x + dx, end.z + dz));
  }
});
test('the first west walk and third-person camera lane are clear of tree canopies', () => {
  const map = makeWorld(vale);
  const obstacles = map
    .around({ x: -6, z: 5 })
    .trees.filter((t) => t.x <= 0 && t.x >= -14 && t.z > 5 && t.z < 10.7);
  assert.deepEqual(obstacles, []);
});
