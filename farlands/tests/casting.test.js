import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { openStore } from '../server/store.js';
import { realm } from '../server/realm.js';
import { createPlayer } from '../core/harvest.js';
function setup(t) {
  let now = 0;
  const db = openStore(':memory:');
  t.after(() => db.close());
  const world = realm(vale, db, () => now);
  const enter = (id) => world.enter(id, { ...createPlayer(vale, id), pos: { x: -13.4, z: 5 } });
  const a = enter('A'),
    b = enter('B');
  const tick = (ms) => {
      now += ms;
      world.tick(Date.now());
    },
    snap = (p) => world.snapshot(p, Date.now()),
    act = (p, msg) => world.act(p, msg, Date.now());
  const cast = (p = a, options = {}) =>
    act(p, { type: 'cast', id: 'reed', fish: 'sprat', ease: false, ...options });
  const pull = (p = a, fields = {}) =>
    act(p, {
      type: 'reel',
      ticket: snap(p).activity?.ticket,
      stage: snap(p).activity?.stage,
      ...fields,
    });
  const signal = (p = a) => {
    tick(snap(p).activity.wait);
    assert.equal(snap(p).activity.ready, true);
  };
  return { a, b, world, db, tick, snap, act, cast, pull, signal };
}
test('cast, hook then pull on server time grants one personal catch; late, early, duplicate or old inputs never earn a second', (t) => {
  const { a, b, db, snap, tick, cast, pull, signal } = setup(t);
  assert.equal(cast(a, { mm: 5000, window: 90000 }).type, 'started');
  const job = snap(a).activity;
  assert.equal(job.ready, false);
  assert.equal(job.stage, 0);
  assert.equal(job.ms, vale.fishing.window);
  assert.equal(snap(b).others[0].activity.action, 'fish');
  assert.equal(snap(b).others[0].activity.ticket, undefined);
  assert.equal(pull().type, 'error');
  assert.equal(snap(a).activity, null);
  assert.deepEqual(a.player.bag, {});
  assert.equal(cast().type, 'started');
  signal();
  assert.equal(pull(a, { ticket: job.ticket }).type, 'error');
  assert.equal(pull().type, 'started');
  assert.equal(pull(a, { stage: 0 }).type, 'error');
  assert.equal(snap(a).activity.stage, 1);
  signal();
  const last = snap(a).activity;
  assert.equal(pull(a, { xp: 9000, mm: 9999, fish: 'koi' }).type, 'notice');
  assert.equal(a.player.angles.sprat.count, 1);
  assert.ok(a.player.angles.sprat.best <= 210);
  assert.equal(a.player.xp.fishing, 15);
  assert.deepEqual(a.player.bag, { sprat: 1 });
  assert.deepEqual(db.load(a.id), a.player);
  assert.equal(pull(a, last).type, 'error');
  assert.equal(a.player.bag.sprat, 1);
  assert.ok(!('angles' in snap(b).others[0]));
  cast();
  tick(20000);
  assert.equal(snap(a).activity, null);
  assert.equal(a.player.bag.sprat, 1);
});
test('two independent anglers share a pier. Late signals, movement, cancellation and failed saves cannot grant progress', (t) => {
  const { a, b, db, world, snap, tick, cast, pull, act, signal } = setup(t);
  for (const fish of ['constructor', null, [], {}, 'perch', 'trout', 'unknown'])
    assert.equal(cast(a, { fish }).type, 'error');
  a.player.pos = { x: 0, z: 6 };
  assert.equal(cast().type, 'error');
  a.player.pos = { x: -13, z: 5 };
  assert.equal(cast(a, { ease: true }).type, 'started');
  assert.equal(cast(b).type, 'started');
  assert.equal(snap(a).activity.ms, 30000);
  assert.equal(cast().type, 'error');
  assert.equal(act(a, { type: 'equip', slot: 'hands', id: 'field' }).type, 'error');
  tick(10000);
  assert.ok(snap(a).activity.ready);
  assert.equal(snap(b).activity, null);
  const ticket = snap(a).activity.ticket;
  assert.equal(act(a, { type: 'cancel' }).type, 'cancelled');
  cast();
  tick(100);
  act(a, { type: 'walk', seq: 1, spans: [[0, 1, 32]], stop: true });
  assert.equal(snap(a).activity, null);
  assert.equal(pull(a, { stage: 0, ticket }).type, 'error');
  cast();
  signal();
  pull();
  signal();
  const save = db.save;
  db.save = () => {
    throw Error('full');
  };
  assert.throws(() => pull(), /full/);
  db.save = save;
  assert.equal(snap(a).activity, null);
  assert.deepEqual(a.player.bag, {});
  assert.deepEqual(a.player.xp, {});
  cast();
  world.leave(a);
  const newA = world.enter(a.id, db.load(a.id));
  assert.equal(snap(newA).activity, null);
  assert.ok(!newA.player.angles);
});
