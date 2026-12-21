import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play } from '../core/play.js';

const now = 10_000;
function act(home, type, data = {}, time = now) {
  const { homes, notice } = play({ homes: [home] }, 0, { type, ...data }, time, () => 0.25);
  assert.ok(notice);
  return homes[0];
}
test('first potatoes carry a fresh village to the lake without mutating the input', () => {
  const start = fresh(now);
  const picked = act(start, 'harvest', { slot: 0 });
  assert.equal(picked.bag.potato, 2);
  assert.equal(start.bag.potato, 0);
  const fed = act(picked, 'travel', { id: 'lake' });
  assert.equal(fed.place, 'lake');
  assert.equal(fed.day, 2);
  assert.equal(fed.bag.potato, 1);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(fed))), fed);
});

test('seed supply never runs out; growth uses real time or a trip', () => {
  let h = act(fresh(now), 'plant', { id: 'berry', slot: 2 });
  assert.throws(() => act(h, 'harvest', { slot: 2 }), /ready/);
  assert.equal(act(h, 'harvest', { slot: 2 }, now + 30000).bag.berry, 2);
  h = act(act(h, 'harvest', { slot: 0 }), 'travel', { id: 'lake' });
  assert.equal(act(h, 'harvest', { slot: 2 }).bag.berry, 2);
});
test('the lake provides reeds for a bench, not unlimited instant driftwood', () => {
  let h = act(fresh(now), 'gather');
  assert.throws(() => act(h, 'gather'), /trail/);
  h = act(act(h, 'harvest', { slot: 0 }), 'travel', { id: 'lake' });
  h = act(act(h, 'gather'), 'make', { id: 'bench' });
  assert.equal(h.bag.reed, 1);
  assert.ok(h.shown.includes('bench'));
  assert.throws(() => act(h, 'make', { id: 'bench' }));
  assert.deepEqual(act(h, 'toggle', { id: 'bench' }).shown, []);
});
test('a bite has a finite window, a miss can be retried; lake friend doubles the catch', () => {
  let h = act(fresh(now), 'cast');
  assert.throws(() => act(h, 'cast'));
  const bite = h.bite;
  assert.equal(act(h, 'reel', {}, bite + 3500).bag.fish, 0);
  h = act(h, 'reel', {}, bite + 50);
  assert.equal(h.bag.fish, 1);
  h = act(act(h, 'harvest', { slot: 0 }, bite + 50), 'travel', { id: 'lake' }, bite + 50);
  h = act(h, 'tame', {}, bite + 50);
  assert.equal(h.pet, 'lake');
  h = act(h, 'cast', {}, bite + 100);
  assert.equal(act(h, 'reel', {}, h.bite).bag.fish, 2);
});
test('unknown and damaged journals are refused; invalid actions never grant items', () => {
  for (const val of [
    null,
    {},
    { ...fresh(now), version: 999 },
    { ...fresh(now), bag: { fish: -2 } },
  ])
    assert.throws(() => restore(val));
  for (const [type, id] of [
    ['travel', '__proto__'],
    ['plant', 'toString'],
    ['constructor'],
    ['harvest'],
    ['make', 'constructor'],
    ['travel', 'lake'],
  ])
    assert.throws(() => act(fresh(now), type, { id }));
});
