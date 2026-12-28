import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realm } from '../server/realm.js';
import { openStore } from '../server/store.js';
import { createPlayer } from '../core/harvest.js';
import { vale } from '../content/vale.js';
function at(t) {
  let time = 10;
  const db = openStore(':memory:');
  t.after(() => db.close());
  const room = realm(vale, db, () => time);
  function join(id, x = 0, z = -14.7) {
    const p = createPlayer(vale, id);
    p.bag = { sunberry: 3, dewplum: 2 };
    p.pos = { x, z };
    return room.enter(id, p);
  }
  function advance(ms) {
    time += ms;
    room.tick(time);
  }
  function act(p, station, action, other = {}) {
    return room.act(p, { type: 'use', id: station, action, ...other }, time);
  }
  return { db, join, advance, act, room, snap: (p) => room.snapshot(p, time) };
}
test('server owns timing, ingredient cost, batch result, expiry and one grant after reconnect', (t) => {
  const { db, join, advance, act, room, snap } = at(t);
  const p = join('cook'),
    q = join('friend');
  assert.equal(
    act(p, 'common', 'cook', { recipe: 'tea', count: 2, ms: 0, xp: 999 })?.type,
    'started',
  );
  assert.equal(snap(q).others[0].activity.action, 'cook');
  assert.ok(!('recipe' in snap(q).others[0].activity));
  assert.equal(act(q, 'common', 'rest').type, 'started');
  assert.equal(act(p, 'common', 'cook', { recipe: 'roast', count: 1 }).type, 'error');
  assert.equal(room.act(p, { type: 'eat', id: 'sunberry' }, 333).type, 'error');
  advance(5599);
  assert.equal(p.player.bag.tea, undefined);
  assert.equal(p.player.bag.sunberry, 3);
  advance(1);
  assert.equal(p.player.bag.tea, 2);
  assert.equal(p.player.xp.cooking, 30);
  assert.equal(p.player.bag.sunberry, 1);
  advance(500);
  assert.equal(p.player.xp.cooking, 30);
  assert.ok(q.player.stats.sleep > 50);
  room.leave(p);
  const restored = room.enter('cook', db.load('cook'));
  assert.deepEqual(restored.player.bag, { sunberry: 1, tea: 2 });
  assert.equal(snap(restored).activity, null);
});
test('out of range, walls, cancel, failure and disconnect cannot grant or spend', (t) => {
  const { db, join, advance, act, room } = at(t);
  const p = join('fern');
  assert.equal(act(p, 'iris', 'sleep')?.type, 'error');
  assert.equal(act(p, 'common', 'drink').type, 'error');
  assert.equal(act(p, 'common', 'cook', { recipe: 'tea', count: 1 }).type, 'started');
  room.act(p, { type: 'cancel' }, 20);
  advance(3000);
  assert.ok(!p.player.xp.cooking);
  act(p, 'common', 'cook', { recipe: 'tea', count: 1 });
  advance(500);
  room.act(p, { type: 'walk', seq: 1, spans: [[0, 1, 45]], stop: false }, 3510);
  advance(4000);
  assert.ok(!p.player.xp.cooking);
  act(p, 'common', 'cook', { recipe: 'tea', count: 1 });
  const save = db.save;
  db.save = () => {
    throw Error('test write failure');
  };
  advance(3000);
  db.save = save;
  assert.equal(p.player.bag.sunberry, 3);
  assert.equal(p.player.xp.cooking, undefined);
  act(p, 'common', 'cook', { recipe: 'tea', count: 2 });
  room.leave(p);
  advance(9000);
  assert.equal(db.load('fern').bag.sunberry, 3);
});
test('inn guests cannot share one bed; leaving frees it. The well and innkeeper respect range', (t) => {
  const { room, act, join, advance } = at(t);
  const a = join('a', -9.2, -21.35),
    b = join('b', -9.2, -21.35);
  assert.equal(act(a, 'poppy', 'sleep')?.type, 'started');
  assert.equal(act(b, 'poppy', 'sleep').type, 'error');
  room.leave(a);
  assert.equal(act(b, 'poppy', 'sleep').type, 'started');
  advance(6500);
  assert.equal(b.player.stats.sleep, 100);
  assert.equal(b.player.stats.hp, 100);
  assert.equal(act(b, 'mara', 'talk').dialogue, 'welcome');
  const w = join('water', 0, -18.5);
  assert.equal(act(w, 'pump', 'drink').type, 'notice');
  assert.equal(w.player.stats.thirst, 100);
});
test('version-one profile keeps progress and suffers no cost offline, never spawns in the new wall', (t) => {
  const { room, join, advance, db } = at(t);
  const p = join('sage', -5, -17);
  assert.notEqual(p.player.pos.z, -17);
  const old = p.player;
  delete old.stats.hp;
  delete old.stats.mp;
  delete old.stats.sleep;
  old.xp = { gathering: 140 };
  old.found = ['sunberry'];
  room.leave(p);
  advance(86400000);
  const next = room.enter('sage', db.load('sage')).player;
  assert.equal(next.stats.sleep, 50);
  assert.equal(next.stats.hunger, 48);
  assert.equal(next.stats.thirst, 54);
  assert.equal(next.xp.gathering, 140);
  assert.deepEqual(next.found, ['sunberry']);
});
