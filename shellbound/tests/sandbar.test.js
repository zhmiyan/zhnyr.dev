import test from 'node:test';
import assert from 'node:assert/strict';
import { sandbar, visibleSandbar, departSandbar } from '../core/sandbar.js';
import { RuleError } from '../core/rules.js';

const home = () => ({ visited: ['cove'], bag: { pearl: 0 }, hunts: 0 });
const room = (...homes) => ({ homes, serial: 0, linked: false, sandbar: null });
const chart = (s, slot, seat = 0) => sandbar.chart(s, seat, {}, 0, () => (slot + 0.5) / 25);
const dig = (s, slot, seat = 0, overrides = {}) =>
  sandbar.dig(s, seat, {
    id: s.sandbar.id,
    step: s.sandbar.clues.length,
    slot,
    ...overrides,
  });

test('a linked departure keeps clues but a replacement cannot inherit credit', () => {
  const s = room(home(), home());
  s.linked = true;
  chart(s, 12);
  dig(s, 0);
  dig(s, 4, 1);
  dig(s, 1, 1);
  s.homes.splice(0, 1);
  departSandbar(s, 0);
  s.linked = false;
  assert.equal(s.sandbar.owner, 0);
  assert.deepEqual(s.sandbar.moves, [2, 0]);
  assert.equal(s.sandbar.clues.length, 3);
  s.homes.push(home());
  assert.throws(() => dig(s, 12, 1), RuleError);
  s.linked = true;
  dig(s, 12);
  assert.equal(s.homes[0].hunts, 1);
  assert.equal(s.homes[0].bag.pearl, 1);
  assert.deepEqual(s.homes[1], home());
});

test('a bridged first-dig win does not pay the idle chart owner', () => {
  const s = room(home(), home());
  s.linked = true;
  chart(s, 9);
  dig(s, 9, 1);
  assert.deepEqual(s.homes[0], home());
  assert.equal(s.homes[1].hunts, 1);
  assert.equal(s.homes[1].bag.pearl, 2);
});

test('a private chart leaves with its owner, not with a spectator', () => {
  const s = room(home(), home());
  chart(s, 12, 1);
  dig(s, 0, 1);
  s.homes.splice(0, 1);
  departSandbar(s, 0);
  assert.equal(s.sandbar.owner, 0);
  assert.deepEqual(s.sandbar.moves, [1, 0]);
  s.homes.push(home());
  s.homes.splice(0, 1);
  departSandbar(s, 0);
  assert.equal(s.sandbar, null);
});

test('a chart exposes no answer; identical clues leave different hiding spots indistinguishable', () => {
  assert.equal(visibleSandbar(null), null);
  const left = room(home()),
    right = room(home());
  chart(left, 0);
  chart(right, 24);
  const view = (s) => visibleSandbar(s.sandbar);
  assert.deepEqual(view(left), { id: 1, owner: 0, clues: [], moves: [0, 0], end: null });
  assert.deepEqual(view(left), view(right));
  assert.equal(dig(left, 4), dig(right, 4));
  assert.deepEqual(view(left), view(right));
  assert.deepEqual(view(left).clues, [{ slot: 4, distance: 4 }]);
});

test('only a cove visitor can chart; only the owner or a bridged neighbor can dig', () => {
  const s = room(home(), home());
  s.homes[0].visited = [];
  assert.throws(() => chart(s, 3), RuleError);
  chart(s, 24, 1);
  assert.throws(() => chart(s, 3, 1), RuleError);
  assert.throws(() => dig(s, 0), RuleError);
  dig(s, 0, 1);
  s.linked = true;
  dig(s, 9);
  assert.deepEqual(s.sandbar.clues, [
    { slot: 0, distance: 8 },
    { slot: 9, distance: 3 },
  ]);
  assert.deepEqual(s.sandbar.moves, [1, 1]);
});

test('malformed, repeated and racing digs never spend a turn', () => {
  const s = room(home(), home());
  s.linked = true;
  assert.throws(() => sandbar.dig(s, 0, { id: 1, step: 0, slot: 1 }), RuleError);
  chart(s, 13);
  dig(s, 0);
  const before = structuredClone(s);
  for (const slot of [-1, 25, null, 0.5, '13', NaN, 0]) {
    assert.throws(() => dig(s, slot, 1), RuleError);
  }
  for (const stale of [{ step: 0 }, { id: 0 }, { step: '1' }, { step: 2 }]) {
    assert.throws(() => dig(s, 13, 1, stale), RuleError);
  }
  assert.deepEqual(s, before);
});

test('two corner clues suffice to win the quick bonus at every possible hiding spot', () => {
  for (let target = 0; target < 25; target++) {
    const s = room(home());
    chart(s, target);
    dig(s, 0);
    if (!s.sandbar.end) dig(s, 4);
    if (!s.sandbar.end) {
      const [west, east] = visibleSandbar(s.sandbar).clues;
      const x = (west.distance - east.distance + 4) / 2;
      const y = west.distance - x;
      dig(s, 5 * y + x);
    }
    assert.deepEqual(s.sandbar.clues.at(-1), { slot: target, distance: 0 });
    assert.deepEqual(s.sandbar.end, { won: true, pearls: 2 });
    assert.equal(s.homes[0].bag.pearl, 2);
    assert.equal(s.homes[0].hunts, 1);
    assert.throws(() => dig(s, 8), RuleError);
  }
});

test('five misses end the hunt unpaid; a fresh chart allows a last-dig win for both diggers', () => {
  const s = room(home(), home());
  s.linked = true;
  chart(s, 24);
  const old = s.sandbar.id;
  for (let i = 0; i < 5; i++) dig(s, i);
  assert.deepEqual(visibleSandbar(s.sandbar).end, { won: false, pearls: 0 });
  assert.throws(() => dig(s, 24), RuleError);
  assert.deepEqual(s.homes, [home(), home()]);
  chart(s, 4);
  assert.throws(() => dig(s, 4, 1, { id: old }), RuleError);
  for (let i = 0; i < 4; i++) dig(s, i);
  dig(s, 4, 1);
  assert.throws(() => dig(s, 5), RuleError);
  for (const h of s.homes) {
    assert.equal(h.bag.pearl, 1);
    assert.equal(h.hunts, 1);
  }
});
