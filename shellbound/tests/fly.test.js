import test from 'node:test';
import assert from 'node:assert/strict';
import { predictor } from '../client/ranging.js';
import { glideAir, edge, nearestRing, waypoint } from '../core/airspace.js';
import { rings } from '../content/sky.js';
const w = (seq, x, z = 0) => ({ id: 42, place: 8, players: [{ seq, x, z }] });
test('sky movement is immediate and replays unacknowledged and partial packets even after a correction', () => {
  const sent = [],
    pilot = predictor(w(0, 0), 0, (p) => sent.push(p), glideAir, 'soar');
  pilot.input(1, 0, 100);
  assert.equal(pilot.point.x, 0.8);
  pilot.flush();
  assert.equal(sent[0].type, 'soar');
  pilot.input(1, 0, 125);
  pilot.flush();
  pilot.input(0, 1, 50);
  pilot.accept(w(1, 0.5), 0);
  assert.deepEqual(pilot.point, { x: 1.5, z: 0.4 });
  pilot.accept(w(0, 0), 0);
  assert.equal(pilot.point.x, 1.5);
  pilot.flush();
  pilot.accept(w(3, 1.5, 0.4), 0);
  assert.deepEqual(pilot.point, { x: 1.5, z: 0.4 });
  assert.deepEqual(
    sent.map((p) => p.seq),
    [1, 2, 3],
  );
});
test('flight boundaries and ring routes stay in world units', () => {
  const p = { x: edge, z: -edge };
  glideAir(9, p, 1, -1, 200);
  assert.deepEqual(p, { x: edge, z: -edge });
  const a = { rings: [] };
  assert.equal(nearestRing(a, rings[0]), 0);
  a.rings.push(0, 2);
  assert.equal(waypoint(a, 'reed').slot, 1);
});
