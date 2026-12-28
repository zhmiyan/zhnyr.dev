import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { makeWorld, height } from '../world/terrain.js';
import * as s from '../world/village.js';
test('doorways lead to level interiors, walls block movement and interactions, old positions recover', () => {
  assert.ok(s.roomAt, 'missing buildings');
  const map = makeWorld(vale);
  for (const room of vale.buildings) {
    const front = room.z + room.d / 2;
    assert.ok(map.canStand(room.x, front));
    assert.ok(!map.canStand(room.x + 2, front));
    for (let z = front + 1; z >= room.z; z -= 0.1) assert.ok(map.canStand(room.x, z));
    assert.equal(s.roomAt(room)?.id, room.id);
    assert.equal(height(room.x, front), height(room.x, room.z));
    const old = { x: room.x + 2, z: front };
    const safe = map.recover(old);
    assert.ok(map.canStand(safe.x, safe.z));
    assert.deepEqual(map.recover(safe), safe);
  }
  const bed = vale.stations.find((v) => v.kind === 'bed');
  assert.ok(!s.reachable({ x: bed.x, z: -25.1 }, bed));
  assert.ok(s.reachable({ x: bed.x, z: bed.z + 1.8 }, bed));
  assert.ok(map.sites.every((t) => !s.roomAt(t)));
});
test('server clock repeats and midnight and noon are distinct', () => {
  assert.ok(s.timeOfDay);
  const cycle = vale.cycleMs;
  assert.equal(s.timeOfDay(0, cycle).label, '00:00');
  assert.equal(s.timeOfDay(cycle / 2, cycle).label, '12:00');
  assert.equal(s.timeOfDay(cycle, cycle).light, 0);
  assert.equal(s.timeOfDay(cycle / 2, cycle).light, 1);
});
