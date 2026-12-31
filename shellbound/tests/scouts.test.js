import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { directory } from '../server/rooms.js';
// A 1.4.0 journal from a starter harvest, a bake, Pip’s first heart and a trip.
const previous = {
  version: 5,
  camp: { biscuits: 1, bakes: 1, bonds: { meadow: { hearts: 1, day: 1 } } },
  press: {},
  positions: {},
  dyes: ['classic'],
  dye: 'classic',
  tea: 0,
  warm: false,
  flights: 0,
  best: 0,
  lanterns: false,
  book: { best: {}, last: null, bait: false, claimed: [] },
  hat: 'none',
  hats: ['none'],
  stamps: [],
  inbox: [],
  hunts: 0,
  orders: 0,
  orderDay: 0,
  pass: 0,
  chowder: 0,
  day: 2,
  place: 'lake',
  bag: {
    potato: 2,
    carrot: 1,
    berry: 0,
    mint: 0,
    corn: 0,
    wood: 0,
    reed: 0,
    honey: 0,
    opal: 0,
    fish: 0,
    relic: 0,
    cap: 0,
    silk: 0,
    conch: 0,
    pearl: 0,
    chowder: 0,
    taffy: 0,
    pie: 0,
    tea: 0,
    bun: 0,
    soup: 0,
  },
  built: [],
  shown: [],
  friends: ['meadow'],
  pet: 'meadow',
  visited: ['meadow', 'lake'],
  bite: 0,
  forage: 0,
  stats: { harvest: 5, fish: 0, ruins: 0 },
  beds: [null, null, null],
};
test('Fireside villages keep their heart, biscuits, inventory and timers in a new scout book', () => {
  const h = restore(previous);
  assert.deepEqual(h, {
    ...previous,
    version: 14,
    gem: fresh(0).gem,
    reef: fresh(0).reef,
    nook: fresh(0).nook,
    air: { rings: [], letters: [], lit: {}, dragon: null, wing: 'dawn', gifts: {}, dock: 'spire' },
    cafe: { book: {}, awning: 'poppy' },
    moon: { routes: {}, spirit: null },
    derby: { records: {}, flag: null },
    haven: {},
    rescues: [],
    rider: null,
  });
  assert.deepEqual(restore(h), h);
  for (const change of [
    { rider: 'pea' },
    { rescues: ['nowhere'] },
    { rescues: ['lake', 'lake'] },
    { rescues: null },
    { rescues: undefined },
    { rescues: ['lake'], rider: 'pea' },
    { rescues: ['lake'], rider: 'constructor' },
  ])
    assert.throws(() => restore({ ...h, ...change }));
});

import { fields, regions, babies } from '../content/scouts.js';
const go = (s, seat, type, data = {}, now = 100) => play(s, seat, { type, ...data }, now, () => 0);
const begin = (s = room([fresh(1)]), seat = 0) =>
  go(s, seat, 'scout', { place: s.homes[seat].place, after: s.roam?.id ?? 0 });
const at = (s, i = 0) => s.roam.players[i];
function move(s, x, z, ms = 120, seat = 0, now = at(s, seat).clock + ms) {
  return go(s, seat, 'pace', { id: s.roam.id, seq: at(s, seat).seq + 1, steps: [[x, z, ms]] }, now);
}
test('walking uses elapsed server time, bounded controls and a monotonic sequence, not positions from clients', () => {
  let s = begin();
  const id = s.roam.id;
  assert.deepEqual([at(s).x, at(s).z], [0, 0]);
  assert.throws(() => go(s, 0, 'pace', { id, seq: 1, x: 11, z: 0 }));
  for (const steps of [
    [[1, 0, -1]],
    [[1, 0, 1000]],
    [[null, 0, 10]],
    [[1, 0, NaN]],
    [[99, 99, 10]],
    [],
    [
      [1, 1, 125],
      [1, 1, 125],
    ],
  ])
    assert.throws(() => go(s, 0, 'pace', { id, seq: 1, steps }));
  s = move(s, 1, 1, 100);
  assert.ok(Math.abs(Math.hypot(at(s).x, at(s).z) - 0.5) < 1e-6);
  for (const seq of [0, 1, 3])
    assert.throws(() => go(s, 0, 'pace', { id, seq, steps: [[1, 0, 100]] }, 200));
  for (let i = 0; i < 15; i++) s = move(s, 1, 0, 130, 0, 200);
  assert.ok(at(s).x < 2.5, 'cannot move faster by flooding input');
  assert.equal(view(s, 0).roam.players[0].seq, 16);
  assert.ok(!('clock' in view(s, 0).roam.players[0]));
  assert.deepEqual(s.homes[0], fresh(1));
});

import { stride, canStand, distance } from '../core/stride.js';
function walkTo(s, point, seat = 0) {
  for (let i = 0; i < 55; i++) {
    const p = at(s, seat),
      d = distance(point, p);
    if (d < 0.12) return s;
    s = move(s, (point.x - p.x) / d, (point.z - p.z) / d, Math.min(125, d * 200), seat);
  }
  assert.fail(`cannot reach ${JSON.stringify(point)} in ${s.roam.place}`);
}
const flag = { x: 0, z: 0 };
const ask = (s, slot, seat = 0) => go(s, seat, 'whistle', { id: s.roam.id, slot });
const sendHome = (s, seat = 0) => go(s, seat, 'shelter', { id: s.roam.id });
function fetchOne(s, slot, seat = 0) {
  s = walkTo(s, fields[s.roam.place].babies[slot], seat);
  s = ask(s, slot, seat);
  return sendHome(walkTo(s, flag, seat), seat);
}
test('the whistle and flag require physical reach, an escort and an unfinished round', () => {
  let s = begin();
  const target = fields.meadow.babies[0];
  assert.throws(() => ask(s, 0));
  assert.throws(() => sendHome(s));
  s = walkTo(s, target);
  s = ask(s, 0);
  assert.deepEqual(at(s).trail, [0]);
  assert.throws(() => ask(s, 0));
  assert.throws(() => sendHome(s));
  s = sendHome(walkTo(s, flag));
  assert.deepEqual(s.roam.safe, [0]);
  assert.equal(s.homes[0].bag.pearl, 0);
  s = fetchOne(s, 1);
  s = fetchOne(s, 2);
  assert.equal(s.roam.end, true);
  assert.deepEqual(s.homes[0].rescues, ['meadow']);
  assert.equal(s.homes[0].rider, 'pea');
  assert.equal(s.homes[0].bag.pearl, 2);
  assert.equal(s.homes[0].camp.biscuits, 1);
  assert.throws(() => sendHome(s));
  const earned = s.homes[0];
  s = begin(s);
  for (const k of [2, 0, 1]) s = fetchOne(s, k);
  assert.deepEqual(s.homes[0], earned);
  assert.throws(() => go(s, 0, 'rideAlong', { id: 'coral' }));
  s = go(s, 0, 'rideAlong', { id: 'rosie' });
  assert.equal(restore(s.homes[0]).rider, 'rosie');
  s = go(s, 0, 'rideAlong', { id: null });
  assert.equal(s.homes[0].rider, null);
});

test('all 18 snails have a clear path to the flag; boundaries and blocking pools cannot be crossed', () => {
  assert.equal(Object.keys(babies).length, 18);
  assert.equal(regions.length, 6);
  let h = fresh(1);
  for (const place of regions) {
    h.place = place;
    if (!h.visited.includes(place)) h.visited.push(place);
    let s = begin(room([h]));
    for (const [i, baby] of fields[place].babies.entries()) {
      assert.ok(canStand(place, baby.x, baby.z));
      s = fetchOne(s, i);
    }
    assert.ok(s.roam.end);
    h = restore(s.homes[0]);
    for (const [x, z, r] of [...fields[place].pools, ...fields[place].islands]) {
      const p = { ...flag };
      stride(place, p, x, z, 3000);
      assert.ok(canStand(place, p.x, p.z));
      assert.ok(distance(p, { x, z }) >= r);
    }
  }
  assert.equal(h.bag.pearl, 12);
  assert.equal(h.camp.biscuits, 6);
  assert.equal(h.dyes.includes('aurora'), true);
});

test('a bridged field supports simultaneous guides and awards the whole family only to participants', () => {
  let s = begin(room([fresh(1), fresh(1)]));
  const id = s.roam.id;
  assert.throws(() => go(s, 0, 'dye', { id: 'aurora' }));
  assert.throws(() => go(s, 1, 'tagAlong', { id }));
  s = go(s, 0, 'bridge');
  s = go(s, 1, 'tagAlong', { id });
  assert.throws(() => go(s, 1, 'tagAlong', { id }));
  s = walkTo(s, fields.meadow.babies[0], 0);
  assert.equal(at(s, 1).x, 0);
  s = walkTo(s, fields.meadow.babies[0], 1);
  s = ask(s, 0, 1);
  assert.throws(() => ask(s, 0, 0));
  s = sendHome(walkTo(s, flag, 1), 1);
  s = walkTo(s, flag);
  s = fetchOne(s, 1);
  s = fetchOne(s, 2);
  for (const i of [0, 1]) {
    const v = view(s, i);
    assert.deepEqual(v.home.rescues, ['meadow']);
    assert.equal(v.peer.rider, 'pea');
    assert.equal(v.roam.prize, true);
    assert.ok(!('rescues' in v.peer));
  }
  let t = begin(room([fresh(1), fresh(1)]));
  t = go(t, 1, 'bridge');
  t = go(t, 1, 'tagAlong', { id: t.roam.id });
  for (const k of [0, 1, 2]) t = fetchOne(t, k);
  assert.deepEqual(t.homes[1], fresh(1));
  assert.equal(view(t, 1).roam.prize, false);
});

test('an escort releases followers on disconnect and a replacement cannot inherit steps or credit', () => {
  let a, b, c;
  const writes = [];
  const dir = directory(
    { load: () => fresh(0), save: (keys, homes) => writes.push({ keys, homes }) },
    () => 0,
  );
  const host = dir.join({
    key: 'a',
    send: (v) => {
      a = v;
    },
  });
  const guest = dir.join(
    {
      key: 'b',
      send: (v) => {
        b = v;
      },
    },
    a.room,
  );
  host.act({ type: 'bridge' });
  host.act({ type: 'scout', place: 'meadow', after: 0 });
  const { id } = a.roam;
  guest.act({ type: 'tagAlong', id });
  host.act({ type: 'pace', id, seq: 1, steps: [[1, 0, 80]] });
  assert.equal(a.kind, 'motion');
  assert.equal(b.kind, 'motion');
  assert.ok(!('home' in a));
  assert.equal(a.roam.players[0].x, b.roam.players[0].x);
  assert.equal(writes.length, 0);
  host.leave();
  assert.equal(b.seat, 0);
  assert.equal(b.roam.players[0].x, 0);
  assert.equal(b.roam.players[1], null);
  const peer = dir.join(
    {
      key: 'c',
      send: (v) => {
        c = v;
      },
    },
    b.room,
  );
  assert.throws(() => peer.act({ type: 'tagAlong', id }));
  guest.act({ type: 'bridge' });
  peer.act({ type: 'tagAlong', id });
  assert.equal(c.roam.players[1].seq, 0);
  guest.act({ type: 'leaveSearch', id });
  assert.equal(c.roam.players[0], null);
  peer.act({ type: 'leaveSearch', id });
  assert.equal(c.roam, null);
  peer.leave();
  guest.leave();
  assert.equal(dir.count(), 0);
});

import { departScouts } from '../core/scouts.js';
test('a detached player drops their escort, while a survivor can still save all three', () => {
  let s = begin(room([fresh(1), fresh(1)]));
  s = go(s, 0, 'bridge');
  s = go(s, 1, 'tagAlong', { id: s.roam.id });
  s = ask(walkTo(s, fields.meadow.babies[1]), 1);
  s = ask(walkTo(s, fields.meadow.babies[0], 1), 0, 1);
  assert.deepEqual(at(s, 0).trail, [1]);
  assert.deepEqual(at(s, 1).trail, [0]);
  s.homes.shift();
  departScouts(s, 0);
  s.linked = false;
  assert.deepEqual(at(s).trail, [0]);
  s = sendHome(walkTo(s, flag));
  s = fetchOne(s, 2);
  s = fetchOne(s, 1);
  assert.equal(s.roam.end, true);
  assert.equal(s.homes[0].rider, 'pea');
});
test('a partial group can escort several at once; a delayed old whistle or old steps never affect a new search', () => {
  let s = begin();
  const id = s.roam.id;
  for (const k of [0, 1, 2]) s = walkTo(ask(walkTo(s, fields.meadow.babies[k]), k), flag);
  assert.equal(at(s).trail.length, 3);
  s = sendHome(s);
  assert.ok(s.roam.end);
  assert.equal(at(s).saved, 3);
  s = begin(s);
  assert.throws(() => go(s, 0, 'whistle', { id, slot: 0 }));
  assert.throws(() => go(s, 0, 'pace', { id, seq: 1, steps: [[1, 0, 100]] }));
});
