import test from 'node:test';
import assert from 'node:assert/strict';
import * as kit from '../core/threads.js';
import { vale } from '../content/vale.js';
import { createPlayer, validate, drain, forage } from '../core/harvest.js';
import { prepare } from '../core/kitchen.js';

const fresh = () => createPlayer(vale, 'Fern 41');
test('invalid authored gesture gates fail at boot rather than crashing the emote menu', () => {
  const b = structuredClone(vale);
  b.gestures.flower.requires = { skill: 'missing', level: 2 };
  assert.throws(() => validate(b));
});
test('gear affects only the correct activity and never swaps with clothing', () => {
  assert.ok(kit.equip);
  const p = fresh(),
    spot = { x: 0, z: 5, kind: 'briar' };
  const gather = (a) => forage(vale, a, spot, 0, 100).player;
  assert.equal(gather(p).xp.gathering, 10);
  const a = kit.equip(vale, p, 'hands', 'field').player;
  assert.equal(gather(a).xp.gathering, 12);
  const b = kit.dress(vale, a, {
    look: { ...kit.current(vale, a), hat: 'ears', back: 'cape' },
    slot: 0,
    name: p.name,
  }).player;
  const c = kit.equip(vale, b, 'hands', 'oven').player;
  const d = kit.recall(vale, c, 0).player;
  assert.equal(d.gear.hands, 'oven');
  assert.equal(gather(d).xp.gathering, 10);
  const cooked = prepare(vale, gather(d), 'roast', 1, 'fire');
  assert.equal(cooked.player.xp.cooking, 13);
  assert.equal(cooked.player.bag.roast, 1);
  const e = kit.equip(vale, d, 'charm', 'spring').player;
  assert.ok(drain(vale, e, 60).stats.thirst > drain(vale, d, 60).stats.thirst);
  assert.equal(kit.equip(vale, e, 'charm', 'none').player.gear.charm, 'none');
  assert.ok(kit.equip(vale, e, 'charm', 'field').error);
  assert.ok(kit.equip(vale, e, '__proto__', 'spring').error);
});
test('earned unlocks cannot be fabricated, existing wreath owners may hide and restore it', () => {
  const p = fresh(),
    look = kit.current(vale, p);
  assert.ok(kit.dress(vale, p, { name: 'Pip', look: { ...look, hat: 'chef' } }).error);
  assert.ok(kit.equip);
  assert.ok(kit.equip(vale, p, 'charm', 'moon').error);
  p.xp.cooking = 30;
  p.found = [...vale.collection.goal];
  assert.ok(kit.dress(vale, p, { name: 'Pip', look: { ...look, hat: 'chef' } }).player);
  assert.ok(kit.equip(vale, p, 'charm', 'moon').player);
  assert.ok(kit.wreath(vale, p));
  const hidden = kit.dress(vale, p, { name: 'Pip', look: { ...look, wreath: 'off' } }).player;
  assert.ok(!kit.wreath(vale, hidden));
  assert.deepEqual(hidden.found, p.found);
});
test('a new fabric dye and equipment effect are data only; invalid cross-references fail startup', () => {
  const b = structuredClone(vale);
  assert.ok(b.threads.gear);
  b.threads.fields.coat.options.moss = { label: 'Moss', color: '#537e48' };
  b.threads.gear.hands.options.tester = { label: 'Test', xp: { gathering: 7 } };
  validate(b);
  const p = fresh(),
    dyed = kit.dress(b, p, { name: 'Pip', look: { ...kit.current(b, p), coat: 'moss' } }).player;
  assert.equal(dyed.look.coat, 'moss');
  assert.equal(kit.bonus(b, kit.equip(b, p, 'hands', 'tester').player, 'gathering'), 7);
  b.threads.gear.hands.options.tester.xp.bad = 7;
  assert.throws(() => validate(b));
});
test('a saved outfit recalls clothing, not features, identity, gear or progress', () => {
  assert.ok(kit.dress, 'no wardrobe');
  const p = fresh();
  const look = { ...kit.current(vale, p), hair: 'braids', coat: 'rose', cut: 'festival' };
  const saved = kit.dress(vale, p, { look, name: '  Moss   Kite ', slot: 1 });
  assert.equal(saved.player.name, 'Moss Kite');
  assert.equal(saved.player.look.cut, 'festival');
  assert.equal(saved.player.styles[1].coat, 'rose');
  assert.ok(!('hair' in saved.player.styles[1]));
  assert.deepEqual(saved.player.bag, {});
  assert.deepEqual(saved.player.xp, {});
  assert.equal(p.name, 'Fern 41');
  const other = kit.dress(vale, saved.player, {
    look: { ...look, hair: 'bun', coat: 'pine' },
    name: 'Pip',
  }).player;
  const recalled = kit.recall(vale, other, 1).player;
  assert.equal(recalled.name, 'Pip');
  assert.equal(recalled.look.hair, 'bun');
  assert.equal(recalled.look.coat, 'rose');
  assert.ok(kit.recall(vale, p, 0).error);
  for (const bad of [
    { name: '<tag>' },
    { name: '    ' },
    { name: 'a'.repeat(40) },
    { look: { ...look, hair: 'constructor' } },
    { look: { ...look, coat: '#012345' } },
    { look: { ...look, gear: {} } },
    { look: null },
    { slot: 3 },
    { slot: -1 },
    { slot: '0' },
  ])
    assert.ok(kit.dress(vale, p, { look, name: 'Iris', ...bad }).error, JSON.stringify(bad));
});
