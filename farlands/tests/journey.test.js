import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.js';
import { realm } from '../server/realm.js';
import { vale } from '../content/vale.js';
import { predictor } from '../client/predict.js';
import { makeWorld, speed } from '../world/terrain.js';
import { createPlayer, distance } from '../core/harvest.js';

const map = makeWorld(vale);
test('irregular frames, collisions and steering match the authoritative sim on diagonal, reversal and repeated direction changes', () => {
  let now = 0;
  const simulation = realm(vale, { delays: () => new Map() }, () => now);
  const actor = simulation.enter('crew', createPlayer(vale, 'Finch'));
  const sent = [],
    acks = [];
  const p = predictor(map, (m) => sent.push({ m, at: now + 80 }));
  p.accept(structuredClone(simulation.snapshot(actor, now)), now);
  const schedule = [8, 7, 19, 14, 11, 7, 21];
  const axis = [
    { x: -1, z: 0 },
    { x: 0, z: -1 },
    { x: 1, z: 1 },
    { x: 0.2, z: 0.1 },
    { x: 0, z: 1 },
  ];
  let i = 0,
    peak = 0;
  for (; now < 5000; now += schedule[i++ % schedule.length]) {
    p.input(axis[Math.floor(now / 1100)], now);
    const pose = p.sample(now);
    if (now > 1300 && now < 2000) assert.ok(pose.pos.z > -5);
    while (sent.length && sent[0].at <= now) {
      simulation.act(actor, sent.shift().m, now);
      acks.push({ packet: structuredClone(simulation.snapshot(actor, now)), at: now + 90 });
    }
    while (acks.length && acks[0].at <= now) {
      p.accept(acks.shift().packet, now);
      peak = Math.max(peak, distance(p.position(), pose.pos));
    }
  }
  p.input({ x: 0, z: 0 }, now);
  while (sent.length) {
    now += 50;
    simulation.act(actor, sent.shift().m, now);
  }
  p.accept(simulation.snapshot(actor, now), now);
  assert.ok(peak < 0.0001);
  assert.ok(distance(actor.player.pos, p.position()) < 1e-8);
  assert.equal(p.pending(), 0);
});

test('release and reconnect preserve a schema-1 save and do not persist any network history', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'vale-legacy-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = join(folder, 'old.sqlite');
  const store = openStore(file);
  const legacy = {
    v: 1,
    name: 'Sage',
    pos: { x: 0, z: 6 },
    stats: { hunger: 75, thirst: 41 },
    bag: { sunberry: 1 },
    xp: { gathering: 35 },
    found: ['sunberry', 'dewplum', 'bellpear'],
  };
  store.save('profile', legacy);
  let now = 0;
  const server = realm(vale, store, () => now),
    actor = server.enter('profile', store.load('profile'));
  now = 250;
  server.act(actor, { type: 'walk', seq: 1, spans: [[0, -1, 80]], stop: true }, now);
  server.leave(actor);
  store.close();
  const reopened = openStore(file);
  t.after(() => reopened.close());
  const loaded = reopened.load('profile');
  assert.ok(Math.abs(loaded.pos.z - (6 - speed * 0.08)) < 1e-8);
  assert.deepEqual(
    { ...loaded, pos: legacy.pos },
    { ...legacy, stats: { ...createPlayer(vale, 'Sage').stats, ...legacy.stats } },
  );
});

test('a silent or failed transport never stores phantom movement or spends a future sequence number', () => {
  let allowed = false;
  const sent = [];
  const p = predictor(map, (m) => {
    if (!allowed) return false;
    sent.push(m);
    return true;
  });
  const start = { me: { pos: { x: 0, z: 6 } }, ack: 0, angle: 0 };
  p.accept(start, 0);
  p.input({ x: 1, z: 0 }, 10);
  p.sample(55);
  p.accept(start, 70);
  assert.equal(p.pending(), 0);
  assert.equal(p.position().x, 0);
  allowed = true;
  p.input({ x: 1, z: 0 }, 75);
  p.sample(125);
  assert.equal(sent[0].seq, 1);
});
