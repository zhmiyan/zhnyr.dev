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
  assert.equal(world.snapshot(a, 0).protocol, 6);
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
