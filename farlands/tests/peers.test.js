import { test } from 'node:test';
import assert from 'node:assert/strict';
import { peers } from '../client/peers.js';
const state = (now, x, angle = 0) => ({
  now,
  others: x === null ? [] : [{ number: 9, name: 'Fern', pos: { x, z: 2 }, moving: true, angle }],
});
test('remote travelers move between samples without wrapping the long way, despawn promptly and never extrapolate', () => {
  assert.ok(peers, 'missing remote interpolation');
  const track = peers();
  track.push(state(5000, 0, 3.1), 0);
  track.push(state(5100, 0.5, -3.1), 100);
  const a = track.sample(150)[0],
    b = track.sample(190)[0];
  assert.ok(a.pos.x > 0 && a.pos.x < b.pos.x && b.pos.x < 0.5);
  assert.ok(Math.abs(a.angle) > 3);
  assert.equal(track.sample(1000)[0].pos.x, 0.5);
  assert.equal(track.sample(1000)[0].moving, false);
  track.push(state(5250, null), 1010);
  assert.deepEqual(track.sample(1011), []);
  track.push(state(5300, 15), 1020);
  assert.equal(track.sample(1025)[0].pos.x, 15);
});
test('the public state stays separate from the render cursor even for same-timestamp updates', () => {
  const track = peers();
  const packet = state(0, 0);
  track.push(packet, 0);
  track.push(state(0, 0.1), 1);
  track.push(state(100, 0.5), 100);
  assert.equal(packet.others[0].pos.x, 0);
  assert.ok(track.sample(150)[0].pos.x > 0.1);
});
test('variable arrivals never rewind remote travel or drag a returning player across a long gap', () => {
  assert.ok(peers);
  const track = peers();
  let x = -1;
  for (const [now, received] of [
    [0, 85],
    [100, 217],
    [200, 274],
    [300, 505],
    [400, 513],
    [500, 649],
  ]) {
    track.push(state(now, now / 200), received);
    for (const t of [received, received + 5]) {
      const next = track.sample(t)[0];
      assert.ok(next.pos.x >= x);
      x = next.pos.x;
    }
  }
  track.push(state(2300, 11), 2500);
  assert.equal(track.sample(2500)[0].pos.x, 11);
});
