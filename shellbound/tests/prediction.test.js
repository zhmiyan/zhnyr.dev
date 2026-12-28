import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { fields } from '../content/scouts.js';
import { distance } from '../core/stride.js';

test('movement is immediate and replays pending input exactly once on delayed and duplicate packets', async () => {
  const { predictor } = await import('../client/ranging.js');
  let s = play(room([fresh(0)]), 0, { type: 'scout', place: 'meadow', after: 0 }, 0, () => 0);
  const packets = [];
  const pilot = predictor(view(s, 0).roam, 0, (packet) => packets.push(packet));
  for (let i = 0; i < 5; i++) {
    pilot.input(1, 0, 100);
    pilot.flush();
  }
  assert.ok(Math.abs(pilot.point.x - 2.5) < 1e-6);
  assert.equal(packets.length, 5);
  const snapshots = [];
  for (const [i, packet] of packets.entries()) {
    s = play(s, 0, packet, [110, 325, 327, 411, 625][i]);
    snapshots.push(view(s, 0).roam);
  }
  pilot.input(0, 1, 60);
  const ahead = { ...pilot.point };
  for (const i of [1, 0, 2, 3, 4, 3]) {
    pilot.accept(snapshots[i], 0);
    assert.ok(distance(pilot.point, ahead) < 0.0001);
  }
  pilot.flush();
  s = play(s, 0, packets[5], 700);
  pilot.accept(view(s, 0).roam, 0);
  assert.ok(distance(pilot.point, s.roam.players[0]) < 0.00001);
  assert.ok(pilot.point.z > 0);
});

test('map projection round trips every snail and fits the bounds when rotated', async () => {
  const { cameraBox } = await import('../client/ranging.js');
  for (const [w, h] of [
    [360, 640],
    [844, 390],
    [1280, 800],
    [320, 568],
  ]) {
    const cam = cameraBox(w, h, { x: 3, z: -5 }, true);
    for (const place of Object.values(fields))
      for (const p of place.babies) {
        const { left, top } = cam.project(p);
        assert.ok(left > 0 && left < w && top > 0 && top < h);
        assert.ok(distance(p, cam.invert(left, top)) < 1e-6);
      }
  }
});
