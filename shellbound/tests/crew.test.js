import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../core/play.js';
import { fresh } from '../core/save.js';
const act = (state, seat, type, data = {}) =>
  play(state, seat, { type, ...data }, 10000, () => 0.999);
test('bridge trades need consent and the exact current offer; neither side can spend twice', () => {
  let s = { homes: [fresh(0), fresh(0)] };
  s = act(s, 0, 'harvest', { slot: 0 });
  s = act(s, 1, 'harvest', { slot: 1 });
  const swap = { give: 'potato', want: 'carrot' };
  assert.throws(() => act(s, 0, 'offer', swap));
  s = act(s, 1, 'bridge');
  s = act(s, 0, 'offer', swap);
  const id = s.offer.id;
  assert.throws(() => act(s, 0, 'accept', { id }));
  assert.throws(() => act(s, 1, 'accept', { id: id + 1 }));
  const ok = act(s, 1, 'accept', { id });
  assert.throws(() => act(ok, 1, 'accept', { id }));
  assert.deepEqual(
    ok.homes.map((h) => [h.bag.potato, h.bag.carrot]),
    [
      [1, 1],
      [1, 1],
    ],
  );
  const expired = act(s, 0, 'cancel', { id });
  assert.throws(() => act(expired, 1, 'accept', { id }));
  const empty = structuredClone(s);
  empty.homes[1].bag.carrot = 0;
  assert.throws(() => act(empty, 1, 'accept', { id }));
  assert.equal(empty.homes[0].bag.potato, 2);
});
test('the ruin is shared, spends light on misses and pays both journals once', () => {
  let s = act({ homes: [fresh(0), fresh(0)] }, 0, 'enter');
  const flip = (i) => (s = act(s, i % 2, 'flip', { slot: i, id: s.ruin.id, turn: s.ruin.turn }));
  flip(0);
  assert.throws(() => flip(0));
  flip(1);
  assert.equal(s.ruin.light, 6);
  for (const i of [0, 5, 1, 6, 2, 7, 3, 8, 4, 9]) flip(i);
  assert.equal(s.ruin.end, 'won');
  assert.deepEqual(
    s.homes.map((h) => h.bag.relic),
    [1, 1],
  );
  assert.throws(() => flip(3));
  s = act(s, 1, 'enter');
  for (let i = 0; i < 7; i++) {
    flip(0);
    flip(1);
  }
  assert.equal(s.ruin.end, 'lost');
  assert.equal(s.homes[1].bag.relic, 1);
});

test('concurrent clicks made against the same hidden stones cannot consume a spark or flip in the next vault', () => {
  let s = act({ homes: [fresh(0), fresh(0)], serial: 0 }, 0, 'enter');
  const first = { id: s.ruin.id, turn: 0 };
  s = act(s, 0, 'flip', { ...first, slot: 0 });
  assert.throws(() => act(s, 1, 'flip', { ...first, slot: 1 }), /changed/);
  assert.equal(s.ruin.light, 7);
  assert.equal(s.ruin.turn, 1);
  for (const slot of [5, 1, 6, 2, 7, 3, 8, 4, 9])
    s = act(s, 1, 'flip', { ...first, turn: s.ruin.turn, slot });
  const next = act(s, 1, 'enter');
  assert.throws(() => act(next, 0, 'flip', { ...first, slot: 1 }), /changed/);
  assert.throws(() => act(next, 0, 'flip', { slot: 1 }), /changed/);
});

test('using the last promised supply withdraws the offer without reviving it after a refill', () => {
  let s = act({ homes: [fresh(0), fresh(0)] }, 0, 'bridge');
  s = act(s, 0, 'harvest', { slot: 0 });
  s = act(s, 0, 'harvest', { slot: 1 });
  s = act(s, 1, 'harvest', { slot: 1 });
  s = act(s, 0, 'offer', { give: 'potato', want: 'carrot' });
  const id = s.offer.id;
  s = act(s, 0, 'travel', { id: 'lake' });
  assert.equal(s.offer.id, id);
  s = act(s, 0, 'plant', { slot: 0, id: 'potato' });
  s = act(s, 0, 'cook', { id: 'pie' });
  assert.equal(s.offer, null);
  assert.equal(s.homes[0].bag.pie, 1);
  s = act(s, 0, 'travel', { id: 'meadow' });
  s = act(s, 0, 'harvest', { slot: 0 });
  assert.throws(() => act(s, 1, 'accept', { id }));
  assert.equal(s.homes[1].bag.carrot, 2);
});
