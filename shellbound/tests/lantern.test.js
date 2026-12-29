import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { plans } from '../content/world.js';
const legacy = () => ({
  version: 1,
  day: 9,
  place: 'lake',
  visited: ['meadow', 'lake'],
  bag: { potato: 4, carrot: 3, berry: 1, wood: 5, reed: 0, honey: 2, opal: 0, fish: 1, relic: 1 },
  built: ['bench', 'mill', 'lamp'],
  shown: ['mill', 'bench'],
  friends: ['lake'],
  pet: 'lake',
  bite: 12,
  forage: 33,
  stats: { harvest: 18, fish: 2, ruins: 1 },
  beds: [{ id: 'berry', ready: 40000 }, null, { id: 'carrot', ready: 99 }],
});
const act = (s, seat, type, data = {}, now = 1000) =>
  play(s, seat, { type, ...data }, now, () => 0.15);
test('v1 upgrades idempotently: preserve a running garden, companion, bag and packed pieces', () => {
  const old = legacy(),
    h = restore(old);
  assert.equal(h.version, 12);
  assert.deepEqual(old, legacy());
  for (const key of Object.keys(old).filter((k) => k !== 'version' && k !== 'bag'))
    assert.deepEqual(h[key], old[key]);
  assert.deepEqual(h.bag, { ...fresh(1).bag, ...old.bag });
  assert.equal(h.bag.pie, 0);
  assert.equal(h.bag.silk, 0);
  assert.equal(h.positions.bench, 'porch');
  assert.equal(h.positions.mill, 'ridge');
  assert.deepEqual(restore(h), h);
  delete old.bag.relic;
  assert.throws(() => restore(old));
  delete h.bag.silk;
  assert.throws(() => restore(h));
});

test('starter pie unlocks the Hollow; a glowcap befriends Luma who cooks double', () => {
  let s = room([fresh(1)]);
  const go = (type, data = {}) => {
    s = act(s, 0, type, data);
    return restore(s.homes[0]);
  };
  go('harvest', { slot: 0 });
  assert.throws(() => go('cook', { id: 'pie' }));
  go('harvest', { slot: 1 });
  const cooked = go('cook', { id: 'pie' });
  assert.equal(cooked.bag.potato, 1);
  assert.equal(cooked.bag.carrot, 1);
  assert.equal(cooked.bag.pie, 1);
  go('plant', { slot: 2, id: 'mint' });
  assert.equal(go('travel', { id: 'hollow' }).bag.pie, 0);
  assert.equal(go('harvest', { slot: 2 }).bag.mint, 2);
  go('gather');
  assert.equal(go('tame').pet, 'hollow');
  assert.equal(go('cook', { id: 'pie' }).bag.pie, 2);
  assert.throws(() => go('cook', { id: 'toString' }));
  assert.throws(() => go('eat', { id: 'pie' }));
});

test('snacks only spend on use: tea counts gathers not clicks, soup belongs to its cook, buns need growing beds', () => {
  const h = fresh(1);
  Object.assign(h.bag, { mint: 1, berry: 1, cap: 1, fish: 1, honey: 1, potato: 1 });
  let s = room([h, fresh(1)]);
  for (const id of ['tea', 'soup', 'bun']) s = act(s, 0, 'cook', { id });
  assert.throws(() => act(s, 0, 'eat', { id: 'bun' }));
  s = act(s, 0, 'plant', { slot: 2, id: 'mint' });
  for (const id of ['tea', 'soup', 'bun']) s = act(s, 0, 'eat', { id });
  assert.equal(act(s, 0, 'harvest', { slot: 2 }).homes[0].bag.mint, 2);
  s.homes[0].bag.tea = 1;
  assert.throws(() => act(s, 0, 'eat', { id: 'tea' }));
  assert.equal(act(s, 1, 'enter').ruin.light, 7);
  s = act(s, 0, 'enter');
  assert.equal(s.ruin.light, 9);
  assert.equal(s.homes[0].warm, false);
  for (let i = 0; i < 4; i++) s = act(s, 0, 'gather', {}, 1000 + i * 19000);
  assert.equal(s.homes[0].bag.wood, 14);
  assert.equal(s.homes[0].tea, 0);
});

test('a visitor sees only displayed spots, moves cost nothing, collisions and invalid targets are refused', () => {
  const before = restore(legacy());
  let s = room([before, fresh(0)]);
  const move = (id, slot) => act(s, 0, 'place', { id, slot });
  for (const slot of ['ridge', 'constructor', [], false]) assert.throws(() => move('bench', slot));
  assert.throws(() => move('tent', 'west'));
  s = move('bench', 'bank');
  const h = restore(s.homes[0]);
  assert.deepEqual(h.bag, before.bag);
  const guest = view(s, 1).peer;
  assert.deepEqual(guest.positions, { bench: 'bank', mill: 'ridge' });
  assert.ok(!guest.bag && !guest.built);
  s = act(s, 0, 'toggle', { id: 'bench' });
  assert.ok(!view(s, 1).peer.positions.bench);
  s = move('lamp', 'bank');
  s = act(s, 0, 'toggle', { id: 'bench' });
  assert.notEqual(restore(s.homes[0]).positions.bench, 'bank');
  h.positions.mill = 'bank';
  assert.throws(() => restore(h));
});
test('a full deck packs excess blueprints, still owned and placeable later', () => {
  const h = fresh(1);
  for (const k in h.bag) h.bag[k] = 99;
  let s = room([h]);
  for (const id of Object.keys(plans)) s = act(s, 0, 'make', { id });
  const full = restore(s.homes[0]);
  assert.equal(full.built.length, Object.keys(plans).length);
  assert.equal(full.shown.length, 6);
  assert.throws(() => act(s, 0, 'toggle', { id: 'balloon' }));
  s = act(s, 0, 'toggle', { id: 'mill' });
  s = act(s, 0, 'place', { id: 'balloon', slot: 'ridge' });
  assert.equal(restore(s.homes[0]).positions.balloon, 'ridge');
});
