import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { realm } from '../server/realm.js';
import { openStore } from '../server/store.js';
import { vale as b } from '../content/vale.js';
import { createPlayer } from '../core/harvest.js';
import { ledgerOf } from '../core/market.js';
import { fixtures } from '../world/street.js';
function setup(t) {
  let clock = 0;
  const dir = mkdtempSync(join(tmpdir(), 'deed-')),
    file = join(dir, 'vale.sqlite');
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const db = openStore(file);
  t.after(() => db.close());
  const world = realm(b, db, () => clock);
  function enter(id) {
    const p = {
      ...createPlayer(b, 'Ivy'),
      pos: { x: 24, z: 1 },
      bag: { sunberry: 2 },
      ledger: { ...ledgerOf({}), copper: 40 },
    };
    db.save(id, p);
    return world.enter(id, p);
  }
  const a = enter('secret-A'),
    c = enter('secret-B');
  const view = (p) => world.snapshot(p, clock).plots.birch;
  const change = (p, op, extra = {}) =>
    world.act(
      p,
      {
        type: 'build',
        op,
        id: 'birch',
        revision: ledgerOf(p.player).revision,
        rev: view(p).rev,
        cell: 3,
        part: 'floor',
        dye: 'clay',
        turn: 0,
        ...extra,
      },
      clock,
    );
  return {
    a,
    c,
    db,
    world,
    file,
    change,
    view,
    advance: (n) => {
      clock += n;
      world.tick(Date.now() + clock);
    },
  };
}
test('one permanent deed per traveler; simultaneous claims, lost receipts and disk failures never double-charge', (t) => {
  const { a, c, world, db, file, change, view } = setup(t);
  assert.equal(world.snapshot(a, 0).protocol, 10);
  assert.equal(view(a).rev, 0);
  assert.equal(change(a, 'claim').type, 'notice');
  assert.equal(change(c, 'claim', { rev: 0 }).type, 'error');
  assert.equal(change(c, 'claim').type, 'error');
  assert.equal(view(a).mine, true);
  assert.equal(view(c).mine, false);
  assert.equal(view(c).name, 'Ivy');
  assert.ok(!JSON.stringify(world.snapshot(c, 0)).includes('secret-A'));
  assert.equal(change(a, 'place', { rev: 0, revision: 0 }).type, 'error');
  assert.equal(a.player.ledger.copper, 38);
  const other = new DatabaseSync(file);
  t.after(() => other.close());
  other.exec(
    "CREATE TRIGGER fail_player BEFORE INSERT ON players BEGIN SELECT RAISE(ABORT,'interrupted'); END",
  );
  assert.throws(() => change(a, 'place'), /interrupted/);
  assert.equal(view(a).rev, 1);
  assert.equal(db.load(a.id).ledger.copper, 38);
  assert.equal(db.plots().birch.rev, 1);
  other.exec('DROP TRIGGER fail_player');
  assert.equal(change(a, 'place').type, 'notice');
  world.leave(a);
  const copy = openStore(file);
  t.after(() => copy.close());
  const reopened = realm(b, copy);
  const p = reopened.enter(a.id, copy.load(a.id));
  assert.equal(reopened.snapshot(p, 1).plots.birch.tiles[3].base, 'clay');
  assert.equal(p.player.ledger.copper, 37);
  p.player.pos = { x: 12, z: 1 };
  assert.equal(
    reopened.act(p, { type: 'build', id: 'alder', rev: 0, revision: 2, op: 'claim' }, 1).type,
    'error',
  );
});
test('decorators style only, occupancy prevents trapping and stove access survives stale actions safely', (t) => {
  const { a, c, world, change, view, advance } = setup(t);
  const lot = b.workshop.lots.find((l) => l.id === 'birch');
  change(a, 'claim');
  change(a, 'place');
  c.player.pos = { x: 22.3, z: -2.5 };
  assert.equal(change(a, 'place', { part: 'stove' }).type, 'error');
  assert.equal(view(a).rev, 2);
  c.player.pos = { x: 24, z: -2.5 };
  a.player.pos = { x: 24, z: -1.4 };
  assert.equal(change(a, 'place', { part: 'stove' }).type, 'notice');
  const stove = () => fixtures(b, lot, view(c))[0];
  const cook = (id = stove().id) =>
    world.act(c, { type: 'use', id, action: 'cook', recipe: 'roast', count: 1 }, 900);
  const stale = stove().id;
  assert.equal(cook().type, 'error');
  assert.equal(change(a, 'access').type, 'notice');
  assert.equal(cook(stale).type, 'error');
  assert.equal(cook().type, 'started');
  assert.equal(change(a, 'remove').type, 'error');
  advance(2500);
  assert.equal(c.player.bag.roast, 1);
  assert.equal(change(c, 'style', { part: 'stove', dye: 'lake' }).type, 'error');
  assert.equal(change(a, 'helper', { guest: c.number }).type, 'notice');
  assert.ok(view(c).helper);
  for (const op of ['place', 'remove', 'access', 'release', 'helper'])
    assert.equal(change(c, op).type, 'error');
  const orig = a.player.ledger.copper;
  assert.equal(change(c, 'style', { part: 'stove', dye: 'lake', turn: 1 }).type, 'notice');
  assert.equal(view(a).tiles[3].piece.dye, 'lake');
  assert.equal(a.player.ledger.copper, orig);
  assert.equal(c.player.ledger.copper, 40);
  world.leave(a);
  assert.ok(!view(c).helper);
  assert.equal(change(c, 'style', { part: 'stove' }).type, 'error');
  c.player.pos = { x: 0, z: 6 };
  assert.equal(change(c, 'claim').type, 'error');
});
test('a spare key survives reconnect, never grants edits or a duplicate nap and cannot be recalled under a visitor', (t) => {
  const { a, c, change, view, world, db, file, advance } = setup(t);
  const ok = (r) => assert.equal(r?.type, 'notice', r?.message);
  ok(change(a, 'claim'));
  ok(change(a, 'raise'));
  assert.equal(view(c).cottage.bedroom, false);
  const sleep = (who) =>
    world.act(who, { type: 'use', action: 'sleep', id: `work:birch:${view(who).rev}:quilt` }, 200);
  c.player.pos = { x: 23.9, z: -2.9 };
  assert.equal(sleep(c).type, 'error');
  assert.equal(change(c, 'spare', { guest: a.number }).type, 'error');
  assert.equal(change(a, 'spare', { guest: 9999 }).type, 'error');
  ok(change(a, 'spare', { guest: c.number }));
  assert.equal(view(c).key, true);
  assert.equal(view(a).holder, c.player.name);
  assert.equal(view(c).holder, undefined);
  assert.ok(!JSON.stringify(world.snapshot(c, 1)).includes('secret-'));
  assert.equal(change(c, 'release').type, 'error');
  assert.equal(sleep(c).type, 'error', 'not through a partition');
  world.leave(c);
  const same = world.enter(c.id, db.load(c.id));
  assert.equal(view(same).key, true);
  a.player.pos = { x: 24, z: -4.2 };
  same.player.pos = { x: 23.83, z: -4.18 };
  assert.equal(sleep(same).type, 'started');
  assert.equal(sleep(a).type, 'error');
  assert.equal(change(a, 'lower').type, 'error');
  advance(6600);
  assert.equal(same.player.stats.sleep, 100);
  assert.equal(change(a, 'spare', { guest: 0 }).type, 'error');
  assert.equal(view(same).key, true);
  world.leave(same);
  ok(change(a, 'spare', { guest: 0 }));
  const rejoin = world.enter(c.id, db.load(c.id));
  assert.equal(view(rejoin).key, false);
  assert.ok(rejoin.player.pos.z > -3.35, 'recovered outside the locked room');
  assert.equal(change(a, 'door', { room: 'front' }).type, 'error');
  rejoin.player.pos = { x: 24, z: 1 };
  ok(change(a, 'door', { room: 'front' }));
  ok(change(a, 'spare', { guest: rejoin.number }));
  const copy = openStore(file);
  t.after(() => copy.close());
  const recovered = realm(b, copy);
  const guest = recovered.enter(c.id, copy.load(c.id));
  assert.ok(recovered.snapshot(guest, 2).plots.birch.key);
  ok(change(a, 'release'));
  assert.equal(view(rejoin).key, false);
  assert.ok(!db.plots().birch.spare);
});
test('a public front kitchen cannot be used through the outer wall or from the bedroom', (t) => {
  const { a, c, change, view, world, advance } = setup(t);
  const ok = (r) => assert.equal(r.type, 'notice', r.message);
  ok(change(a, 'claim'));
  ok(change(a, 'place', { cell: 6 + 1 }));
  ok(change(a, 'place', { cell: 6 }));
  ok(change(a, 'place', { cell: 6, part: 'stove' }));
  ok(change(a, 'raise'));
  ok(change(a, 'access'));
  const cook = () =>
    world.act(
      c,
      { type: 'use', action: 'cook', recipe: 'roast', count: 1, id: `work:birch:${view(c).rev}:6` },
      700,
    );
  c.player.pos = { x: 22.3, z: 0.46 };
  assert.equal(cook().type, 'error');
  c.player.pos = { x: 24, z: -0.85 };
  assert.equal(cook().type, 'started');
  assert.equal(change(a, 'door', { room: 'front' }).type, 'error');
  advance(2300);
  assert.equal(c.player.bag.roast, 1);
  a.player.pos = { x: 24, z: -4.13 };
  assert.equal(world.snapshot(c, 0).others.length, 0);
  assert.equal(world.act(c, { type: 'invite', number: a.number }, 1000).type, 'error');
  assert.ok(!JSON.stringify(view(c)).includes('secret-A'));
  assert.equal(view(c).key, false);
});
