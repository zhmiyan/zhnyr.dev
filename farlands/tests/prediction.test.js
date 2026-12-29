import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictor } from '../client/predict.js';
import { vale } from '../content/vale.js';
import { makeWorld, speed } from '../world/terrain.js';
import { distance, createPlayer } from '../core/harvest.js';
import { realm } from '../server/realm.js';
import { validWalk } from '../core/walk.js';

const map = makeWorld(vale),
  north = { x: 0, z: -1 },
  east = { x: 1, z: 0 },
  idle = { x: 0, z: 0 };
const initial = { ack: 0, me: { pos: { x: 0, z: 6 } }, angle: 0 };
function setup() {
  assert.equal(typeof predictor, 'function', 'local prediction missing');
  const out = [];
  const p = predictor(map, (m) => out.push(m));
  p.accept(initial, 0);
  return { p, out };
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
test('a closing link freezes the heading and map before a late frame, not after the first failed write', () => {
  let open = true;
  const messages = [];
  const p = predictor(
    map,
    (m) => {
      messages.push(m);
      return open;
    },
    () => open,
  );
  p.accept(initial, 0);
  p.input(east, 0);
  open = false;
  const pose = p.sample(52);
  assert.deepEqual(pose.pos, initial.me.pos);
  assert.equal(pose.moving, false);
  assert.equal(pose.angle, initial.angle);
  p.input(east, 70);
  p.beforeAction(118);
  assert.deepEqual(messages, []);
  assert.equal(p.pending(), 0);
  assert.deepEqual(p.position(), initial.me.pos);
});
test('input reacts within one frame; immediate turn and release independent of the next reply', () => {
  const { p, out } = setup();
  p.input(north, 0);
  close(p.sample(8).pos.z, 6 - speed * 0.008);
  p.input(east, 15);
  const pose = p.sample(22);
  close(pose.pos.x, speed * 0.007);
  close(pose.pos.z, 6 - speed * 0.015);
  p.input(idle, 28);
  assert.equal(p.sample(28).moving, false);
  close(p.sample(220).pos.x, speed * 0.013);
  assert.ok(out.at(-1).stop);
  assert.ok(out.every((m, i) => validWalk(m, i)));
  assert.equal(initial.me.pos.z, 6);
});

test('reconcile at ack then replay both transmitted and unsent inputs, ignore older ack, ease small and snap large errors', () => {
  const { p, out } = setup();
  p.input(north, 0);
  p.sample(40);
  p.sample(80);
  p.sample(97);
  assert.equal(out.length, 2);
  const z = 6 - speed * 0.097;
  p.accept({ ack: 1, me: { pos: { x: 0, z: 6 - speed * 0.04 + 0.12 } }, angle: 0 }, 97);
  close(p.position().z, z + 0.12);
  close(p.sample(97).pos.z, z);
  p.input(idle, 97);
  assert.equal(p.accept(initial, 100), false);
  close(p.sample(600).pos.z, z + 0.12);
  p.accept({ ack: out.length, me: { pos: { x: 4, z: 1 } }, angle: 0 }, 620);
  assert.deepEqual(p.sample(620).pos, { x: 4, z: 1 });
  assert.equal(p.pending(), 0);
});

test('a short tap survives between renders and stopping sends the final sub-frame before a pick', () => {
  const { p, out } = setup();
  p.input(north, 11);
  p.input(idle, 14);
  p.beforeAction(17);
  assert.deepEqual(out, [{ type: 'walk', seq: 1, spans: [[0, -1, 3]], stop: true }]);
  close(p.position().z, 6 - speed * 0.003);
});

test('queued inputs stay bounded across a suspended tab and stop on lost replies', () => {
  const { p, out } = setup();
  p.input(north, 0);
  p.sample(30000);
  assert.ok(p.position().z >= 6 - speed * 0.1);
  for (let t = 30040; t < 80000; t += 40) p.sample(t);
  assert.ok(out.length <= 64);
  assert.ok(!p.sample(80000).moving);
});

test('real simulation over ordered jitter: camera keeps pace across a seam and arrives exactly on the server path', () => {
  const { p, out } = setup();
  let now = 0,
    tail = 0,
    front = 0,
    frames = 0;
  const server = realm(vale, { delays: () => new Map() }, () => now);
  const actor = server.enter('a', createPlayer(vale, 'Finch'));
  const upward = [],
    downward = [];
  const enqueue = (queue, payload, delay) =>
    queue.push({ at: Math.max(now + delay, queue.at(-1)?.at || 0), payload });
  const jitter = [115, 89, 144, 75, 148, 93, 126];
  let previousZ = 6,
    maxError = 0;
  for (; now <= 3500; now += 5) {
    if (now === 0) p.input(north, now);
    if (now === 2000) p.input(idle, now);
    if (now % 15 === 0) {
      const sample = p.sample(now);
      frames++;
      assert.ok(sample.pos.z <= previousZ + 1e-7);
      previousZ = sample.pos.z;
      maxError = Math.max(
        maxError,
        Math.abs(sample.pos.z - (6 - (speed * Math.min(2000, now)) / 1000)),
      );
    }
    while (tail < out.length) enqueue(upward, out[tail], jitter[tail++ % jitter.length]);
    while (upward[0]?.at <= now) server.act(actor, upward.shift().payload, now);
    if (now % 100 === 0)
      enqueue(
        downward,
        structuredClone(server.snapshot(actor, now)),
        jitter[front++ % jitter.length],
      );
    while (downward[0]?.at <= now) p.accept(downward.shift().payload, now);
  }
  assert.equal(p.pending(), 0);
  close(distance(actor.player.pos, p.position()), 0);
  close(maxError, 0);
  console.log(
    'ordered jitter, ms/leg:',
    Math.min(...jitter),
    Math.max(...jitter),
    'frames',
    frames,
    'largest deviation from ideal m',
    maxError,
  );
});
