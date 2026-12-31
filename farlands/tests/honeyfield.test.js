import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { openStore } from '../server/store.js';
import { realm } from '../server/realm.js';
import { createPlayer, distance } from '../core/harvest.js';
import { makeWorld, height } from '../world/terrain.js';
import { field } from '../content/garden.js';
import { fixtures } from '../world/street.js';
import { reachable } from '../world/village.js';
const at = { x: 5.6, z: 16.9 };
function setup(t, plots = {}) {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const store = { ...db, plots: () => plots };
  const room = realm(vale, store, () => 1000);
  const join = (id) => room.enter(id, db.load(id) ?? { ...createPlayer(vale, id), pos: at });
  const a = join('A'),
    b = join('B');
  let now = 100000;
  const send = (p, op, rev = 0, extra = {}) =>
    room.act(p, { type: 'farm', id: field.id, seed: 'radish', bed: 0, op, rev, ...extra }, now);
  const view = (p) => room.snapshot(p, now);
  return {
    room,
    send,
    view,
    a,
    b,
    db,
    store,
    join,
    advance: (ms) => {
      now += ms;
      room.tick(now);
    },
  };
}
test('Honeyfield sits on solid ground off the lane, with no displaced resource and a dry recovery for returning saves', () => {
  const w = makeWorld(vale);
  assert.equal(w.canStand(field.x, field.z), false);
  assert.equal(w.canStand(at.x, at.z), true);
  assert.ok(reachable(at, field));
  assert.ok(w.canStand(0, field.z));
  const q = w.recover(field);
  assert.ok(w.canStand(q.x, q.z) && reachable(q, field));
  assert.equal(height(field.x, field.z), height(field.x + 3, field.z + 1));
  assert.ok(w.sites.every((p) => distance(p, field) > 5));
  assert.equal(w.around(field).trees.filter((p) => distance(p, field) < 5).length, 0);
});
test('the fixed garden camera sees all three beds without looking through a tree crown', () => {
  const w = makeWorld(vale);
  assert.deepEqual(
    w
      .around(field)
      .trees.filter((t) => Math.abs(t.x - field.x) < 5.5 && t.z > field.z && t.z < field.z + 10.5),
    [],
  );
});
test('only a present, consenting owner can receive one pollination; visits expose no inventory, identity keys, timers or rewards', (t) => {
  const { room, a, b, send, view, join, db, advance } = setup(t);
  assert.equal(view(a).protocol, 10);
  assert.equal(send(a, 'sow', 0, { ms: 1, xp: 9999 }).type, 'notice');
  const visit = (rev = 1) => send(b, 'pollinate', rev, { host: a.number });
  assert.deepEqual(view(b).gardeners, []);
  assert.equal(visit().type, 'error');
  assert.equal(send(a, 'share', 1, { open: true }).type, 'notice');
  const visible = view(b).gardeners[0];
  assert.equal(visible.number, a.number);
  assert.deepEqual(Object.keys(visible).sort(), ['beds', 'name', 'number', 'rev']);
  assert.deepEqual(Object.keys(visible.beds[0]).sort(), ['helped', 'ready', 'seed']);
  assert.ok(!('farm' in view(b).others[0]));
  assert.equal(send(a, 'pollinate', 1, { host: a.number }).type, 'error');
  assert.equal(send(b, 'harvest', 1, { host: a.number }).type, 'error');
  b.player.pos = { x: 0, z: 6 };
  assert.deepEqual(view(b).gardeners, []);
  assert.equal(visit().type, 'error');
  b.player.pos = at;
  assert.equal(visit().type, 'notice');
  assert.equal(visit().type, 'error');
  assert.equal(visit(2).type, 'error');
  assert.equal(db.load(a.id).farm.beds[0].helped, true);
  assert.ok(!b.player.farm);
  assert.deepEqual(b.player.bag, {});
  assert.equal(send(a, 'water', 2).type, 'notice');
  assert.equal(send(a, 'harvest', 3, { now: 99999999 }).type, 'error');
  room.leave(a);
  assert.deepEqual(view(b).gardeners, []);
  const back = join('A');
  assert.ok(!view(back).sharing);
  advance(18000);
  assert.equal(send(back, 'harvest', 3).type, 'notice');
  assert.equal(send(back, 'harvest', 3).type, 'error');
  assert.equal(back.player.bag.radish, 3);
  assert.equal(db.load('A').xp.farming, 15);
});
test('planting needs real reach and idle hands, sharing ends on departure and a failed save leaves the plant intact', (t) => {
  const { a, send, view, store, advance } = setup(t);
  a.player.pos = { x: 0, z: 6 };
  assert.equal(send(a, 'sow').type, 'error');
  a.player.pos = at;
  a.job = {};
  assert.equal(send(a, 'sow').type, 'error');
  a.job = null;
  assert.equal(send(a, 'sow').type, 'notice');
  send(a, 'share', 1, { open: true });
  assert.ok(view(a).sharing);
  a.player.pos = { x: 0, z: 6 };
  advance(50);
  a.player.pos = at;
  assert.ok(!view(a).sharing);
  advance(60000);
  store.save = () => {
    throw Error('disk failure');
  };
  assert.throws(() => send(a, 'harvest', 1), /disk failure/);
  assert.equal(a.player.farm.rev, 1);
  assert.deepEqual(a.player.bag, {});
});
test('an existing planter works for its owner only, using the same beds; the wrong room and stale fixture IDs fail', (t) => {
  const lot = vale.workshop.lots[0];
  const plot = {
    owner: 'A',
    open: true,
    name: 'Ada',
    rev: 7,
    tiles: Array(9).fill(null),
    cottage: { front: true, bedroom: true },
    spare: { id: 'B', label: 'B' },
  };
  plot.tiles[4] = { base: 'pine' };
  plot.tiles[3] = { base: 'pine', piece: { part: 'box', turn: 0, dye: 'plum' } };
  const { a, b, send } = setup(t, { alder: plot });
  const box = fixtures(vale, lot, plot).find((s) => s.kind === 'planter');
  assert.ok(box);
  a.player.pos = b.player.pos = { x: lot.x, z: lot.z + 0.7 };
  assert.equal(send(b, 'sow', 0, { id: box.id }).type, 'error');
  assert.equal(send(a, 'sow', 0, { id: box.id }).type, 'notice');
  a.player.pos = { x: lot.x, z: lot.z - 1.6 };
  assert.equal(send(a, 'water', 1, { id: box.id }).type, 'error');
  a.player.pos = b.player.pos;
  plot.rev++;
  assert.equal(send(a, 'water', 1, { id: box.id }).type, 'error');
  a.player.pos = at;
  assert.equal(send(a, 'water', 1).type, 'notice');
});
