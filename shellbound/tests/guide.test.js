import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh } from '../core/save.js';
import { goal } from '../client/guide.js';
import { room, play } from '../core/play.js';

test('spending the last wood on a letter sends us to supplies, not a disabled bench', () => {
  let s = room([fresh(0)]);
  const go = (type, data = {}) => {
    s = play(s, 0, { type, ...data }, 10, () => 0);
  };
  go('harvest', { slot: 0 });
  go('harvest', { slot: 1 });
  go('tame');
  go('gather');
  go('deliver', { id: 'meadow' });
  go('travel', { id: 'lake' });
  go('gather');
  assert.equal(s.homes[0].bag.wood, 1);
  assert.deepEqual(goal(s.homes[0]), ['Grow a carrot', 'garden']);
});

test('a pinned plan guides through the actual meal, the journey, and the remaining local supply', () => {
  const h = fresh(0);
  h.beds.fill(null);
  assert.deepEqual(goal(h, 'lily'), ['Grow a potato', 'garden']);
  h.bag.potato = 1;
  h.bag.carrot = 1;
  assert.deepEqual(goal(h, 'lily'), ['Bake a pocket pie', 'kitchen']);
  h.bag.pie = 1;
  assert.deepEqual(goal(h, 'lily'), ['Visit Glowcap Hollow', 'map']);
  h.place = 'hollow';
  h.visited.push('hollow');
  assert.deepEqual(goal(h, 'lily'), ['Gather glowcap', 'trail']);
  h.bag.cap = 2;
  h.bag.reed = 1;
  assert.deepEqual(goal(h, 'lily'), ['Fly for glimmer silk', 'flight']);
  h.bag.silk = 2;
  assert.deepEqual(goal(h, 'lily'), ['Build Moon lily pond', 'shop']);
  h.built = ['lily'];
  assert.deepEqual(goal(h, 'lily'), goal(h));
});
