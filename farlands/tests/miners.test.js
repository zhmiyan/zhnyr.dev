import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as v } from '../content/vale.js';
import { realm } from '../server/realm.js';
import { openStore } from '../server/store.js';
import { createPlayer } from '../core/harvest.js';
import { trace } from '../core/quarry.js';
function setup(t) {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const store = { ...db };
  const r = realm(v, store);
  let now = 50000;
  const join = (k) => r.enter(k, db.load(k) ?? { ...createPlayer(v, k), pos: { x: -4, z: 31.4 } }),
    a = join('A'),
    b = join('B'),
    c = join('C');
  const snap = (x) => r.snapshot(x, now),
    board = (x) => snap(x).quarry;
  const command = (x) => {
    const q = board(x);
    return {
      type: 'quarry',
      id: q.id,
      op: 'turn',
      round: q.round,
      rev: q.rev,
      tile: trace(q).next,
    };
  };
  const act = (x, m = command(x)) => r.act(x, m, (now += 130));
  function advance(x) {
    const n = trace(board(x)).lit.length;
    for (let i = 0; i < 3; i++) {
      const event = act(x);
      assert.equal(event.type, 'notice', event.message);
      if (trace(board(x)).lit.length > n) return;
    }
    assert.fail('stuck tile');
  }
  function solve(x) {
    for (let i = 0; i < 16 && !board(x).until; i++) advance(x);
    assert.ok(board(x).until);
  }
  return {
    r,
    db,
    store,
    a,
    b,
    c,
    act,
    snap,
    board,
    command,
    advance,
    solve,
    join,
    tick: (ms) => r.tick((now += ms)),
  };
}
test('only present contributors split the bonus, one payment on simultaneous finishes and none to bystanders', (t) => {
  const { a, b, c, db, board, snap, act, command, advance, solve, tick } = setup(t);
  assert.equal(snap(a).protocol, 10);
  const stale = command(a);
  advance(a);
  assert.deepEqual(board(a), board(b));
  assert.equal(act(b, stale).type, 'error');
  assert.equal(act(b, { ...command(b), tile: stale.tile }).type, 'error');
  assert.ok(!('minerals' in snap(c).others[0]));
  assert.ok(!('idKey' in board(c)));
  solve(b);
  for (const p of [a, b]) {
    assert.equal(p.player.bag.sunrock, 3);
    assert.equal(p.player.xp.mining, 15);
    assert.deepEqual(db.load(p.id).minerals, p.player.minerals);
  }
  assert.deepEqual(c.player.bag, {});
  assert.deepEqual(board(a).team.sort(), [a.number, b.number]);
  assert.equal(act(b, stale).type, 'error');
  tick(v.quarry.rest + 1);
  assert.notEqual(board(c).round, stale.round);
  assert.equal(act(c, stale).type, 'error');
  assert.equal(board(c).rev, 0);
});
test('range, disconnect, jobs and a different station prevent phantom gains', (t) => {
  const { a, b, c, r, act, command, board, advance, solve, tick, join } = setup(t);
  const press = command(a);
  a.job = {};
  assert.equal(act(a, press).type, 'error');
  a.job = null;
  for (const extra of [
    { tile: 99 },
    { id: 'wheel' },
    { tile: '1' },
    { op: 'set' },
    { round: 0 },
    { rev: false },
  ])
    assert.equal(act(a, { ...press, ...extra }).type, 'error');
  advance(a);
  a.player.pos = { x: 0, z: 0 };
  tick(1000);
  assert.equal(board(a), null);
  assert.equal(act(a, press).type, 'error');
  a.player.pos = { ...b.player.pos };
  advance(b);
  r.leave(b);
  const again = join('B');
  solve(c);
  assert.deepEqual(again.player.bag, {});
  assert.deepEqual(a.player.bag, {});
  assert.equal(c.player.bag.sunrock, 2);
  const cut = { type: 'quarry', id: 'wheel', op: 'cut', seam: 'dawn', rev: 1 };
  assert.equal(act(c, cut).type, 'error');
  c.player.pos = { x: -3.8, z: 34.2 };
  assert.equal(act(c, cut).type, 'notice');
  assert.equal(act(c, cut).type, 'error');
  r.leave(c);
  const back = join('C');
  assert.deepEqual(back.player.bag, { sunstone: 1 });
  assert.equal(back.player.xp.refining, 15);
});
test('a failed payout can be retried without advancing the room or splitting a crew', (t) => {
  const { a, b, act, db, store, command, advance, board, solve } = setup(t);
  advance(a);
  const original = store.saveCrew;
  let press;
  store.saveCrew = () => {
    throw Error('disk full');
  };
  for (let k = 0; k < 50; k++) {
    const m = command(b);
    try {
      act(b, m);
    } catch (e) {
      assert.match(e.message, /disk full/);
      press = m;
      break;
    }
  }
  assert.ok(press);
  assert.equal(board(a).rev, press.rev);
  assert.deepEqual(a.player.bag, {});
  assert.deepEqual(b.player.bag, {});
  assert.equal(db.load(a.id), null);
  store.saveCrew = original;
  assert.equal(act(b, press).type, 'notice');
  assert.equal(act(a, press).type, 'error');
  assert.equal(db.load(b.id).bag.sunrock, 3);
});
test('SQLite rolls the first member back on a failure writing the second', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  store.save('a', { v: 1 });
  assert.throws(
    () =>
      store.saveCrew([
        ['a', { v: 1, n: 1 }],
        ['b', { v: 1, n: 1n }],
      ]),
    /BigInt/,
  );
  assert.deepEqual(store.load('a'), { v: 1 });
  assert.equal(store.load('b'), null);
});
