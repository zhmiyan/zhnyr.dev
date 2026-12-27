import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import * as land from '../world/terrain.js';

test('stable chunk seams, distinct site IDs, continuous proximity, movement and solid mill', () => {
  assert.ok(land.makeWorld, 'missing streamed world');
  const a = land.makeWorld(vale),
    b = land.makeWorld(vale);
  assert.notEqual(land.key(-0.1, 6), land.key(0.1, 6));
  const near = a.around({ x: 0.1, z: 6 });
  assert.equal(near.sites.filter((s) => s.id === 'brook').length, 1);
  assert.deepEqual(a.around({ x: -0.1, z: 6 }), b.around({ x: -0.1, z: 6 }));
  assert.equal(new Set(a.sites.map((s) => s.id)).size, a.sites.length);
  assert.equal(a.canStand(land.mill.x, land.mill.z), false);
  assert.ok(a.canStand(0, 6));
  let pos = { x: 0, z: 6 };
  for (let i = 0; i < 50; i++) pos = a.step(pos, { x: 0, z: -10 }, 0.05);
  assert.ok(pos.z < 0 && pos.z > -10);
  assert.ok(!a.canStand(300, 0));
});
