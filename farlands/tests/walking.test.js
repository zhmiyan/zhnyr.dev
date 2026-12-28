import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realm } from '../server/realm.js';
import { vale } from '../content/vale.js';
import { createPlayer, distance } from '../core/harvest.js';
import { speed, mill } from '../world/terrain.js';

function enter() {
  let clock = 0;
  const server = realm(vale, { delays: () => new Map() }, () => clock);
  const actor = server.enter('test', createPlayer(vale, 'Birch'));
  return {
    actor,
    tick: (now) => {
      clock = now;
      server.tick(now);
    },
    send: (m, now) => {
      clock = now;
      server.act(actor, m, now);
      return server.snapshot(actor, now);
    },
  };
}
const walk = (seq, spans, stop = false) => ({ type: 'walk', seq, spans, stop });

test('a movement ack covers exactly the integrated spans, no continued walking on silence', () => {
  const { send, actor, tick } = enter();
  const start = actor.player.pos;
  const state = send(
    walk(1, [
      [0, -1, 40],
      [1, 0, 10],
    ]),
    50,
  );
  assert.equal(state.ack, 1);
  assert.ok(state.moving);
  assert.ok(Math.abs(state.me.pos.z - start.z + speed * 0.04) < 1e-9);
  assert.ok(Math.abs(state.me.pos.x - start.x - speed * 0.01) < 1e-9);
  const pos = { ...state.me.pos };
  tick(365);
  assert.deepEqual(actor.player.pos, pos);
  assert.ok(!actor.moving);
  assert.equal(send(walk(2, [], true), 400).ack, 2);
});

test('server rejects malformed, duplicated, skipped or fabricated movement and caps total distance by its clock', () => {
  const { send, actor } = enter();
  const start = actor.player.pos;
  const packet = walk(1, [[1, 1, 100]]);
  for (const invalid of [
    walk(2, [[0, 1, 10]]),
    walk(1, [[0, 2, 10]]),
    walk(1, [[1, 0, 3000]]),
    walk(1, [[1, 0, -30]]),
    walk(1, [[1, 0, 0.5]]),
    walk(1, [
      [1, 0, 80],
      [0, 0, 80],
    ]),
    walk(1, [[1, null, 4]]),
    walk(1, []),
    { type: 'move', x: 1, z: 0 },
    walk(1, [null]),
    { type: 'walk', seq: 1, pos: { x: 87, z: 86 } },
  ]) {
    assert.equal(send(invalid, 50).ack, 0);
  }
  assert.deepEqual(actor.player.pos, start);
  const p = send(packet, 50).me.pos;
  assert.ok(Math.abs(distance(start, p) - speed * 0.05) < 1e-8);
  send(packet, 60);
  assert.deepEqual(actor.player.pos, p);
  for (let seq = 2; seq <= 10; seq++) send({ ...packet, seq }, 60);
  assert.ok(distance(start, actor.player.pos) <= speed * 0.060001);
  assert.equal(send(walk(11, [], true), 70).moving, false);
});

test('substeps cannot walk through a trunk, mill wall or edge of the vale', () => {
  for (const [x, z, dx, dz] of [
    [-6, 0, 0, -1],
    [mill.x, mill.z + 6, 0, -1],
    [110, 0, 1, 0],
  ]) {
    const { send, actor } = enter();
    actor.player.pos = { x, z };
    for (let i = 1; i <= 30; i++) send(walk(i, [[dx, dz, 100]]), i * 100);
    assert.ok(distance(actor.player.pos, { x, z }) > 1);
    if (x === 110) assert.ok(actor.player.pos.x <= vale.region.radius);
    else assert.ok(actor.player.pos.z > (x === -6 ? -5 : mill.z + mill.r));
  }
});
