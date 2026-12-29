import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as b } from '../content/vale.js';
import { createPlayer, validate, eat } from '../core/harvest.js';
import { equip, current, dress, bonus } from '../core/threads.js';
import * as rules from '../core/market.js';
const traveler = () => ({
  ...createPlayer(b, 'Ember'),
  bag: { sunberry: 4 },
  found: ['sunberry'],
  gear: { hands: 'field' },
  xp: { gathering: 40 },
});
const deal = (p, mode, key = 'sunberry', n = 1, extra = {}, record = {}, now = 100, book = b) =>
  rules.exchange(
    book,
    p,
    record,
    { mode, key, n, revision: p.ledger?.revision ?? 0, ...extra },
    now,
  );
test('the bank moves whole units, preserves discoveries, and never adds bank stock to edible inventory', () => {
  const p = traveler();
  const a = deal(p, 'deposit', 'sunberry', 4).player;
  assert.deepEqual(p.bag, { sunberry: 4 });
  assert.deepEqual(a.bag, {});
  assert.deepEqual(a.found, p.found);
  assert.equal(a.ledger.banks.vale.sunberry, 4);
  assert.equal(a.ledger.copper, 0);
  assert.equal(a.ledger.revision, 1);
  assert.ok(eat(b, a, 'sunberry').error);
  assert.ok(deal(a, 'withdraw', 'sunberry', 1, { revision: 0 }).error);
  const w = deal(a, 'withdraw', 'sunberry', 3).player;
  assert.deepEqual(w.bag, { sunberry: 3 });
  assert.equal(w.ledger.banks.vale.sunberry, 1);
  assert.deepEqual(w.xp, p.xp);
  assert.equal(a.ledger.banks.vale.sunberry, 4);
  for (const bad of [0, -1, 0.5, '2', 1e20, null, {}, true, 5])
    assert.ok(deal(w, 'withdraw', 'sunberry', bad).error);
  for (const key of ['__proto__', 'constructor', 'other', [], null])
    assert.ok(deal(w, 'deposit', key).error);
  const full = { ...w, bag: { sunberry: 30 } };
  assert.ok(deal(full, 'withdraw').error);
  const max = { ...w, ledger: { ...w.ledger, banks: { vale: { sunberry: b.market.capacity } } } };
  assert.ok(deal(max, 'deposit').error);
});
test('funded requests pay from a finite purse, close on the last unit and do not resurrect a stale ticket', () => {
  const p = traveler(),
    buy = b.market.orders.sunberry;
  const posted = rules.board(b, {}, 0).sunberry;
  assert.equal(posted.left, buy.target);
  assert.equal(posted.funds, buy.target * buy.price);
  const fill = (who, qty, record = {}, now = 200, lot = posted.lot) =>
    deal(who, 'deliver', 'sunberry', qty, { lot, price: 999, xp: 4000 }, record, now);
  const first = fill(p, 2);
  assert.equal(first.player.ledger.copper, buy.price * 2);
  assert.equal(first.player.xp.commerce, buy.xp * 2);
  assert.equal(first.player.bag.sunberry, 2);
  assert.deepEqual(p.xp, { gathering: 40 });
  assert.equal(first.player.ledger.delivered, 2);
  const remaining = rules.board(b, first.record, 200).sunberry;
  assert.equal(remaining.funds, posted.funds - first.player.ledger.copper);
  assert.equal(remaining.left, buy.target - 2);
  const loaded = { ...p, bag: { sunberry: 30 } };
  assert.ok(fill(loaded, remaining.left + 1, first.record).error);
  const last = fill(loaded, remaining.left, first.record);
  const closed = rules.board(b, last.record, 200).sunberry;
  assert.equal(closed.funds, 0);
  assert.equal(closed.left, 0);
  assert.ok(fill(p, 1, last.record, closed.until - 1).error);
  const restocked = rules.board(b, last.record, closed.until).sunberry;
  assert.equal(restocked.lot, posted.lot + 1);
  assert.equal(restocked.left, buy.target);
  assert.ok(fill(p, 1, last.record, closed.until).error);
  assert.equal(
    fill(p, 1, last.record, closed.until, restocked.lot).player.ledger.copper,
    buy.price,
  );
  assert.ok(fill({ ...p, bag: {} }, 1).error);
});
test('purchases unlock permanent gear and cosmetics, never auto-equip; Commerce 2 earns a cap', () => {
  let p = traveler();
  const wear = (p, k) => dress(b, p, { name: 'Ember', look: { ...current(b, p), ...k } });
  const gloves = (p) => equip(b, p, 'hands', 'guild');
  assert.ok(gloves(p).error);
  assert.ok(wear(p, { back: 'parcel' }).error);
  assert.ok(wear(p, { hat: 'plume' }).error);
  assert.ok(deal(p, 'buy', 'guild').error);
  p = deal({ ...p, bag: { sunberry: 6 } }, 'deliver', 'sunberry', 6, { lot: 1 }).player;
  assert.equal(wear(p, { hat: 'plume' }).player.look.hat, 'plume');
  assert.match(p.ledger.receipt, /Merchant cap/);
  const a = deal(p, 'buy', 'guild');
  assert.equal(a.player.gear.hands, 'field');
  assert.equal(a.player.ledger.copper, p.ledger.copper - b.market.shop.guild.cost);
  assert.deepEqual(a.player.ledger.bought, ['guild']);
  assert.equal(bonus(b, gloves(a.player).player, 'gathering'), 3);
  assert.equal(bonus(b, gloves(a.player).player, 'cooking'), 4);
  const bought = deal(p, 'buy', 'parcel').player;
  assert.equal(wear(bought, { back: 'parcel' }).player.look.back, 'parcel');
  assert.ok(deal(bought, 'buy', 'parcel').error);
  assert.ok(deal(p, 'buy', 'parcel', 2).error);
  assert.ok(deal(p, 'buy', '__proto__').error);
  assert.ok(deal(p, 'buy', 'unknown').error);
});
test('authored requests and purchases fail closed on invalid references, unsafe amounts or broken counters', () => {
  for (const alter of [
    (m) => delete m.shop.parcel,
    (m) => (m.shop.guild.cost = -2),
    (m) => (m.shop.bell.slot = 'hat'),
    (m) => (m.orders.bread = m.orders.tart),
    (m) => (m.orders.tart.price = 1.2),
    (m) => (m.orders.tea.target = 0),
    (m) => (m.turnaround = NaN),
    (m) => (m.station = 'oven'),
    (m) => (m.capacity = 0),
    (m) => (m.orders.sunberry.xp = Number.MAX_SAFE_INTEGER),
  ]) {
    const copy = structuredClone(b);
    alter(copy.market);
    assert.throws(() => validate(copy));
  }
  const copy = structuredClone(b);
  copy.items.fig = { ...b.items.sunberry, name: 'Fig' };
  copy.market.orders.fig = { ...b.market.orders.tea, price: 11 };
  validate(copy);
  const fig = deal(
    { ...traveler(), bag: { fig: 1 } },
    'deliver',
    'fig',
    1,
    { lot: 1 },
    {},
    0,
    copy,
  );
  assert.equal(fig.player.ledger.copper, 11);
  assert.ok(fig.player.ledger.receipt.includes('Fig'));
});
