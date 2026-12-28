import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motion } from '../client/moves.js';
import { vale } from '../content/vale.js';

test('each gesture has a distinct timed pose, reduced-motion hold and finite end', () => {
  assert.ok(motion, 'gestures must affect the 3D rig');
  const poses = new Set();
  for (const [id, { ms }] of Object.entries(vale.gestures)) {
    const move = { id, start: 100, side: 1 };
    const at = (t, reduce = false) => motion(vale, move, 100 + ms * t, reduce);
    assert.equal(at(1), null);
    assert.deepEqual(at(0.25, true), at(0.6, true));
    const frame = at(0.34);
    assert.ok(Object.values(frame).flat().every(Number.isFinite));
    assert.notDeepEqual(frame, at(0.6));
    poses.add(JSON.stringify(frame));
  }
  assert.equal(poses.size, Object.keys(vale.gestures).length);
});
