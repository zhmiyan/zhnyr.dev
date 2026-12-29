import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as b } from '../content/vale.js';
import { createPlayer, validate } from '../core/harvest.js';
import { ledgerOf } from '../core/market.js';
import { blank, plan } from '../core/workshop.js';
const build = (state, op, more = {}) =>
  plan(b, state.player, state.plot, { op, dye: 'lake', ...more });
const start = (amount = 25) =>
  build(
    {
      player: { ...createPlayer(b, 'Finch'), ledger: { ...ledgerOf({}), copper: amount } },
      plot: blank(),
    },
    'claim',
  );
test('a cottage is paid once, has a private bedroom, and repacks without changing the underlying workshop', () => {
  const a = start(),
    home = build(a, 'raise');
  assert.equal(home.cost, 6);
  assert.equal(home.xp, 30);
  assert.equal(home.player.ledger.copper, 17);
  assert.deepEqual(home.plot.cottage, { roof: 'lake', front: true, bedroom: false });
  assert.deepEqual(home.plot.tiles, a.plot.tiles);
  assert.ok(!a.plot.cottage);
  assert.ok(build(home, 'raise').error);
  assert.ok(build(start(7), 'raise').error);
  assert.ok(build(a, 'raise', { dye: 'garbage' }).error);
  const painted = build(home, 'roof', { dye: 'clay' });
  assert.equal(painted.plot.cottage.roof, 'clay');
  assert.equal(painted.cost, 0);
  const closed = build(painted, 'door', { room: 'front' });
  assert.ok(!closed.plot.cottage.front);
  assert.ok(build(home, 'door', { room: 'whatever' }).error);
  const packed = build(closed, 'lower');
  assert.equal(packed.player.kit.cottage, 1);
  assert.ok(!packed.plot.cottage);
  assert.deepEqual(packed.plot.tiles, a.plot.tiles);
  const again = build(packed, 'raise');
  assert.equal(again.cost, 0);
  assert.equal(again.xp, 0);
  assert.equal(again.player.xp.construction, 30);
  const free = build(again, 'release');
  assert.equal(free.player.kit.cottage, 1);
  assert.ok(!free.plot.cottage);
});
test('a bed never consumes old furnishings and locking the front also locks the rear', () => {
  const place = (s, cell, part = 'floor') => build(s, 'place', { turn: 0, cell, part });
  const deck = place(place(start(), 1), 0),
    bench = place(deck, 0, 'bench');
  assert.ok(build(bench, 'raise').error);
  assert.equal(bench.plot.tiles[0].piece.part, 'bench');
  const home = build(deck, 'raise');
  assert.ok(place(home, 0, 'lamp').error);
  const open = build(home, 'door', { room: 'bedroom' });
  assert.equal(open.plot.cottage.bedroom, true);
  const shut = build(open, 'door', { room: 'front' });
  assert.equal(shut.plot.cottage.bedroom, false);
  assert.ok(build(shut, 'door', { room: 'bedroom' }).error);
  const bad = structuredClone(b);
  bad.workshop.cottageCost = 0;
  assert.throws(() => validate(bad));
});
import { makeWorld } from '../world/terrain.js';
import { integrate } from '../core/walk.js';
import { fixtures } from '../world/street.js';
test('both street facings give identical predicted and authoritative paths; a locked room also excludes a returning guest', () => {
  const map = makeWorld(b),
    house = build(start(), 'raise').plot;
  for (const l of b.workshop.lots.slice(0, 3)) {
    const rows = { [l.id]: { ...house, owner: 'owner', spare: { id: 'holder', label: 'Finch' } } };
    map.applyPlots(rows);
    assert.equal(typeof map.forTraveler, 'function');
    const pos = (z) => ({ x: l.x, z: l.z + z * l.face });
    const cross = (m) => integrate(m, pos(3.7), [[0, -l.face, 1050]], 1050).pos;
    const blocked = cross(map.forTraveler('visitor'));
    assert.ok((blocked.z - l.z) * l.face > -0.85);
    assert.ok((blocked.z - l.z) * l.face < 1);
    for (const id of ['owner', 'holder'])
      assert.ok((cross(map.forTraveler(id)).z - l.z) * l.face < -1.3);
    const pred = makeWorld(b);
    pred.applyPlots({ [l.id]: { ...house, key: false, mine: false } });
    assert.deepEqual(cross(pred), blocked);
    pred.applyPlots({ [l.id]: { ...house, key: true, mine: false } });
    assert.deepEqual(cross(pred), cross(map.forTraveler('holder')));
    assert.ok(!map.forTraveler('visitor').canStand(l.x, pos(-1.7).z));
    assert.ok(map.forTraveler('visitor').canStand(l.x, pos(1.4).z));
    assert.ok(!map.forTraveler('owner').canStand(l.x + 2.7, l.z));
    assert.equal(fixtures(b, l, house).filter((s) => s.actions.includes('sleep')).length, 1);
  }
});
