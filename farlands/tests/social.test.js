import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { realm } from '../server/realm.js';
import { openStore } from '../server/store.js';
import { current } from '../core/threads.js';
import { createPlayer } from '../core/harvest.js';
test('a solo gesture has a bounded server lifetime, is interruptible and is never saved', (t) => {
  const { a, b, act, snap, advance, store, world } = room(t);
  for (const id of ['constructor', 'duet', 'garbage', 'flower', null, ['wave']])
    assert.equal(act(a, 'emote', { id })?.type, 'error');
  assert.equal(act(a, 'emote', { id: 'wave', ms: 999999 })?.type, 'notice');
  const pose = snap(a).gesture;
  assert.equal(pose.id, 'wave');
  assert.deepEqual(snap(b).others[0].gesture, pose);
  advance(6000);
  assert.equal(snap(a).gesture, null);
  act(a, 'emote', { id: 'bow' });
  assert.equal(snap(a).gesture.id, 'bow');
  act(a, 'walk', { seq: 1, spans: [[1, 0, 60]], stop: true });
  assert.equal(snap(a).gesture, null);
  a.player.pos = { x: -2.5, z: -13 };
  advance(480);
  act(a, 'emote', { id: 'clap' });
  assert.equal(act(a, 'use', { id: 'common', action: 'rest' }).type, 'started');
  assert.equal(snap(a).gesture, null);
  assert.equal(act(a, 'emote', { id: 'wave' }).type, 'error');
  assert.equal(act(a, 'equip', { id: 'field', slot: 'hands' }).type, 'error');
  world.leave(a);
  assert.ok(!('gesture' in store.load(a.id)));
});
test('acceptance is recipient-only, fresh and private; matching dance clocks do not move either player', (t) => {
  const { a, b, c, act, snap, advance, world } = room(t),
    initial = [{ ...a.player.pos }, { ...b.player.pos }];
  assert.equal(act(a, 'invite', { number: a.number })?.type, 'error');
  assert.equal(act(a, 'invite', { number: c.number })?.type, 'error');
  assert.equal(act(a, 'invite', { number: b.number })?.type, 'notice');
  const { ticket } = snap(b).invite;
  assert.equal(snap(c).invite, null);
  assert.equal(snap(b).gesture, null);
  for (const who of [a, c]) assert.equal(act(who, 'accept', { ticket }).type, 'error');
  assert.equal(act(b, 'accept', { ticket: ticket + 1 }).type, 'error');
  assert.equal(act(b, 'accept', { ticket }).type, 'notice');
  assert.equal(snap(a).gesture.id, 'duet');
  assert.equal(snap(a).gesture.start, snap(b).gesture.start);
  assert.deepEqual([a.player.pos, b.player.pos], initial);
  assert.equal(snap(a).invite, null);
  assert.equal(act(b, 'accept', { ticket }).type, 'error');
  advance(600);
  act(b, 'walk', { seq: 1, spans: [[0, -1, 60]], stop: true });
  assert.equal(snap(a).gesture, null);
  assert.equal(snap(b).gesture, null);
  advance(10000);
  act(a, 'invite', { number: b.number });
  act(b, 'accept', { ticket: snap(b).invite.ticket });
  assert.ok(snap(a).gesture);
  world.leave(a);
  assert.equal(snap(b).gesture, null);
});
test('distance, walls, expiry, decline, movement and stale clicks prevent a dance', (t) => {
  const { a, b, act, snap, advance } = room(t);
  const invite = () => act(a, 'invite', { number: b.number });
  a.player.pos = { x: -7, z: -17.9 };
  b.player.pos = { x: -7, z: -16.2 };
  assert.equal(invite()?.type, 'error');
  a.player.pos = { x: 0, z: 6 };
  b.player.pos = { x: 1.4, z: 6 };
  invite();
  const { ticket } = snap(b).invite;
  assert.equal(act(b, 'decline', { ticket }).type, 'notice');
  assert.equal(snap(a).invite, null);
  assert.equal(invite().type, 'error');
  advance(10000);
  invite();
  assert.equal(act(b, 'accept', { ticket }).type, 'error');
  const next = snap(b).invite;
  advance(22000);
  assert.equal(act(b, 'accept', next).type, 'error');
  assert.equal(snap(a).invite, null);
  invite();
  act(a, 'walk', { seq: 1, spans: [[1, 0, 20]], stop: true });
  assert.equal(snap(b).invite, null);
  advance(10000);
  invite();
  const active = snap(b).invite;
  b.player.pos.x = 8;
  assert.equal(act(b, 'accept', active).type, 'error');
});
function room(t) {
  const store = openStore(':memory:');
  t.after(() => store.close());
  let time = 10000;
  const world = realm(vale, store, () => time);
  const add = (id, x) => world.enter(id, { ...createPlayer(vale, id), pos: { x, z: 6 } });
  const a = add('Pip', 0),
    b = add('Iris', 1.6),
    c = add('Fern', 7);
  return {
    a,
    b,
    c,
    world,
    store,
    act: (who, type, extra = {}) => world.act(who, { type, ...extra }, time),
    snap: (who) => world.snapshot(who, time),
    advance: (ms) => {
      time += ms;
      world.tick(time);
    },
  };
}
test('v0.3.0 traveler adds a look once; nearby peers get only public fields and interrupted writes cannot edit the live player', (t) => {
  const { a, b, world, store, act, snap, advance } = room(t);
  const traveler = {
    v: 1,
    name: 'Hare 228',
    pos: { x: 0, z: 6 },
    stats: { hp: 95, mp: 72, hunger: 50, thirst: 76, sleep: 83 },
    bag: { tea: 2 },
    xp: { gathering: 30, cooking: 15 },
    found: ['sunberry', 'bellpear', 'dewplum', 'tea'],
  };
  a.player = structuredClone(traveler);
  const look = { ...current(vale, traveler), hat: 'ears', back: 'wings' };
  assert.equal(act(a, 'dress', { look, name: 'Ivy', slot: 2 })?.type, 'notice');
  advance(650);
  assert.equal(act(a, 'equip', { slot: 'hands', id: 'field' }).type, 'notice');
  advance(650);
  const peer = snap(b).others.find((p) => p.number === a.number);
  assert.deepEqual(peer.look, look);
  assert.equal(peer.crown, true);
  assert.equal(peer.name, 'Ivy');
  for (const key of ['id', 'styles', 'gear', 'bag', 'xp', 'stats', 'found', 'invite'])
    assert.ok(!(key in peer));
  assert.deepEqual(store.load(a.id), {
    ...traveler,
    name: 'Ivy',
    look,
    gear: { hands: 'field' },
    styles: a.player.styles,
  });
  const save = store.save;
  store.save = () => {
    throw Error('disk full');
  };
  assert.throws(() => act(a, 'dress', { look, name: 'Oops' }));
  assert.equal(a.player.name, 'Ivy');
  store.save = save;
  world.leave(a);
  const rejoined = world.enter(a.id, store.load(a.id));
  assert.equal(rejoined.player.styles[2].hat, 'ears');
});
