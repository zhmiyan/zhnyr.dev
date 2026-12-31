import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../server/store.js';
import { realm } from '../server/realm.js';
import { vale } from '../content/vale.js';
import { createPlayer } from '../core/harvest.js';
const order = {
  type: 'trade',
  id: 'nell',
  mode: 'deliver',
  key: 'sunberry',
  n: 1,
  lot: 1,
  revision: 0,
};
function setup(t) {
  const path = mkdtempSync(join(tmpdir(), 'exchange-')),
    file = join(path, 'state.sqlite');
  t.after(() => rmSync(path, { recursive: true, force: true }));
  const book = structuredClone(vale);
  book.market.orders.sunberry.target = 1;
  const db = openStore(file);
  t.after(() => db.close());
  const room = realm(book, db);
  const enter = (name) => {
    const p = {
      ...createPlayer(book, name),
      pos: { x: -3, z: 0 },
      bag: { sunberry: 3 },
      found: ['sunberry'],
    };
    db.save(name, p);
    return room.enter(name, p);
  };
  const a = enter('Ash'),
    b = enter('Bee');
  return {
    db,
    file,
    room,
    a,
    b,
    book,
    trade: (p, extra = {}, now = 800) => room.act(p, { ...order, ...extra }, now),
  };
}
test('one paid last unit survives a restart, bank and wallet stay private and an old command cannot be replayed', (t) => {
  const { db, file, room, a, b, book, trade } = setup(t);
  assert.equal(room.snapshot(a, 800).protocol, 10);
  assert.equal(trade(a).type, 'notice');
  assert.equal(trade(b).type, 'error');
  assert.equal(trade(a).type, 'error');
  assert.equal(room.snapshot(b, 800).orders.sunberry.left, 0);
  assert.equal(a.player.ledger.copper, 5);
  assert.equal(b.player.ledger, undefined);
  assert.equal(b.player.bag.sunberry, 3);
  assert.equal(a.player.bag.sunberry, 2);
  assert.equal(trade(a, { mode: 'deposit', revision: 1 }).type, 'notice');
  assert.equal(a.player.ledger.banks.vale.sunberry, 1);
  const peer = room.snapshot(b, 800).others[0];
  assert.equal(peer.ledger, undefined);
  assert.equal(peer.bag, undefined);
  assert.equal(peer.xp, undefined);
  const restored = openStore(file);
  t.after(() => restored.close());
  const other = realm(book, restored);
  const a2 = other.enter(a.id, restored.load(a.id));
  assert.deepEqual(a2.player, a.player);
  assert.deepEqual(other.snapshot(a2, 801).orders, room.snapshot(a, 801).orders);
  const now = 800 + book.market.turnaround;
  assert.equal(other.act(a2, { ...order, revision: 2 }, now).type, 'error');
  assert.equal(other.act(a2, { ...order, lot: 2, revision: 2 }, now).type, 'notice');
  assert.equal(restored.load(a.id).ledger.copper, 10);
});
test('failed write rolls the order back; full and closing branches cannot double-pay', (t) => {
  const { db, a, b, room, file, trade, book } = setup(t);
  const other = openStore(file);
  t.after(() => other.close());
  const second = realm(book, other),
    guest = second.enter(b.id, other.load(b.id));
  const fault = new DatabaseSync(file);
  t.after(() => fault.close());
  fault.exec(
    "CREATE TRIGGER stop_receipt BEFORE INSERT ON players BEGIN SELECT RAISE(ABORT,'full'); END",
  );
  const original = structuredClone(a.player);
  assert.throws(() => trade(a), /full/);
  assert.deepEqual(a.player, original);
  assert.deepEqual(db.load(a.id), original);
  assert.deepEqual(db.market('vale').record, {});
  assert.equal(room.snapshot(a, 800).orders.sunberry.left, 1);
  fault.exec('DROP TRIGGER stop_receipt');
  assert.equal(trade(a).type, 'notice');
  assert.equal(second.act(guest, order, 801).type, 'error');
  assert.deepEqual(db.load(b.id), b.player);
  assert.equal(second.snapshot(guest, 801).orders.sunberry.left, 0);
});
test('only the attended stall accepts transactions; shortcuts and busy players are refused', (t) => {
  const { room, trade, a, db } = setup(t);
  const previous = structuredClone(a.player);
  assert.equal(trade(a, { id: 'pump' }).type, 'error');
  a.job = {};
  assert.equal(trade(a).type, 'error');
  a.job = null;
  a.player.pos = { ...vale.region.spawn };
  assert.equal(trade(a).type, 'error');
  a.player.pos = previous.pos;
  assert.equal(room.act(a, { type: 'use', id: 'nell', action: 'market' }, 800).type, 'error');
  assert.deepEqual(db.load(a.id), previous);
  assert.deepEqual(a.player, previous);
});
