import test from 'node:test';
import assert from 'node:assert/strict';
import { play, room, view } from '../core/play.js';
import { fresh, restore } from '../core/save.js';
const act = (s, seat, type, data = {}, draw = () => 0.45) =>
  play(s, seat, { type, ...data }, 1, draw);
const steer = (s, seat, col) =>
  act(s, seat, 'steer', { id: s.flight.id, step: s.flight.path.length, col });
const unlocked = () => {
  const h = fresh(0);
  h.visited.push('hollow');
  return h;
};
test('launch needs a visit, one gust per trip, latest step only, no relaunch midflight', () => {
  assert.throws(() => act(room([fresh(1)]), 0, 'launch'), /Hollow/);
  let s = act(room([unlocked()]), 0, 'launch');
  const id = s.flight.id;
  assert.throws(() => act(s, 0, 'launch'));
  assert.deepEqual(view(s, 0).flight, s.flight);
  assert.equal(s.flight.rows.length, 7);
  for (const col of ['2', null, -1, 1.5, 5]) assert.throws(() => steer(s, 0, col));
  s = steer(s, 0, 4);
  assert.equal(s.flight.gust, false);
  assert.throws(() => steer(s, 0, 2));
  assert.throws(() => act(s, 0, 'steer', { id, step: 0, col: 3 }));
  assert.equal(s.flight.path.length, 1);
});

function gold(s) {
  s.flight.rows = Array.from({ length: 7 }, () => [-2, 1, 2, 0, 0]);
  return s;
}
test('pilots pay no entry fee and split a relay bonus; no duplicate or idle earnings', () => {
  let s = gold(act(room([unlocked(), fresh(1)]), 0, 'launch'));
  assert.throws(() => steer(s, 1, 2));
  s = act(s, 1, 'bridge');
  const first = s.flight.id;
  for (let i = 0; i < 7; i++) s = steer(s, i % 2, 2);
  for (const h of s.homes) {
    assert.equal(restore(h).bag.silk, 4);
    assert.equal(h.best, 14);
    assert.ok(h.lanterns);
    assert.equal(h.flights, 1);
  }
  assert.throws(() => steer(s, 0, 2));
  s = gold(act(s, 0, 'launch'));
  assert.throws(() => act(s, 0, 'steer', { step: 0, id: first, col: 2 }));
  for (let i = 0; i < 7; i++) s = steer(s, 0, 1);
  assert.equal(s.homes[0].bag.silk, 5);
  assert.equal(s.homes[1].bag.silk, 4);
  assert.equal(s.homes[0].best, 14);
});
test('a stormy flight pays nothing and allows retry', () => {
  let s = gold(act(room([unlocked()]), 0, 'launch'));
  for (let i = 0; i < 7; i++) s = steer(s, 0, 0);
  assert.equal(s.flight.score, 0);
  assert.equal(s.homes[0].bag.silk, 0);
  assert.equal(s.homes[0].lanterns, false);
  assert.ok(s.flight.end);
  s = act(s, 0, 'launch');
  assert.equal(s.flight.gust, true);
});
test('all sampled skies have a gold route without gusts', () => {
  let k = 111;
  const roll = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    const { flight: f } = act(room([unlocked()]), 0, 'launch', {}, roll);
    let best = [-50, -50, 0, -50, -50];
    for (const row of f.rows) {
      assert.deepEqual(
        [...row].sort((a, b) => a - b),
        [-2, 0, 0, 1, 2],
      );
      best = row.map((v, j) => v + Math.max(...best.slice(Math.max(0, j - 1), j + 2)));
    }
    assert.ok(Math.max(...best) >= 11);
  }
});

test('earn a finish, dye once, re-equip for free and show the dye but never the collection', () => {
  let s = gold(act(room([unlocked(), fresh(0)]), 0, 'launch'));
  const choose = (id) => act(s, 0, 'dye', { id });
  assert.throws(() => choose('lagoon'));
  for (let i = 0; i < 7; i++) s = steer(s, 0, 2);
  s = choose('lagoon');
  assert.equal(s.homes[0].bag.silk, 2);
  assert.throws(() => choose('lagoon'));
  s = choose('classic');
  s = choose('lagoon');
  assert.equal(restore(s.homes[0]).bag.silk, 2);
  const peer = view(s, 1).peer;
  assert.equal(peer.dye, 'lagoon');
  assert.equal(peer.lanterns, true);
  assert.ok(!peer.dyes && !peer.bag);
  s = act(s, 0, 'harvest', { slot: 0 });
  s = act(s, 0, 'travel', { id: 'lake' });
  assert.equal(s.homes[0].lanterns, false);
  assert.equal(s.homes[0].dye, 'lagoon');
});

import { directory } from '../server/rooms.js';
import { openStore } from '../server/store.js';
test('a departing host passes the wick, not their moves, to a lone guest', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  store.save(['a'], [unlocked()]);
  const d = directory(store, () => 0.45);
  let a, b;
  const host = d.join({ key: 'a', send: (m) => (a = m) });
  const guest = d.join({ key: 'b', send: (m) => (b = m) }, a.room);
  host.act({ type: 'bridge' });
  host.act({ type: 'launch' });
  const fly = (p) => p.act({ type: 'steer', id: b.flight.id, step: b.flight.path.length, col: 2 });
  fly(host);
  fly(host);
  fly(guest);
  host.leave();
  assert.deepEqual(b.flight.moves, [1, 0]);
  while (!b.flight.end) fly(guest);
  assert.ok(!b.flight.end.relay);
  assert.equal(store.load('a', 0).bag.silk, 0);
  assert.equal(store.load('b', 0).bag.silk, b.flight.end.silk);
});
