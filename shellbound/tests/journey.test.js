import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, restore } from '../core/save.js';
import { play, room, view } from '../core/play.js';
import { plans, places, items } from '../content/world.js';

test('a solo trail can reach the beacon and every companion from seed, without trading or a prefilled bag', () => {
  let s = room([fresh(0)]),
    now = 1;
  const home = () => s.homes[0];
  const doIt = (type, data = {}) => {
    s = play(s, 0, { type, ...data }, now, () => 0.999);
    restore(home());
  };
  const gather = () => doIt('gather');
  const travel = (id) => doIt('travel', { id });
  const pick = (slot) => doIt('harvest', { slot });
  gather();
  pick(0);
  pick(1);
  doIt('tame');
  doIt('plant', { id: 'berry', slot: 0 });
  travel('lake');
  gather();
  pick(0);
  for (let j = 0; j < 2; j++) {
    doIt('cast');
    now = home().bite;
    doIt('reel');
  }
  doIt('tame');
  travel('grove');
  gather();
  doIt('tame');
  travel('peak');
  gather();
  doIt('tame');
  now += 20000;
  gather();
  doIt('cook', { id: 'pie' });
  doIt('plant', { id: 'corn', slot: 0 });
  travel('hollow');
  gather();
  doIt('tame');
  pick(0);
  travel('cove');
  gather();
  doIt('tame');
  assert.deepEqual(home().friends, Object.keys(places));
  for (let j = 0; j < 3; j++) {
    doIt('enter');
    for (const slot of [0, 5, 1, 6, 2, 7, 3, 8, 4, 9])
      doIt('flip', { slot, id: s.ruin.id, turn: s.ruin.turn });
    assert.equal(view(s, 0).ruin.end, 'won');
  }
  doIt('make', { id: 'tower' });
  assert.ok(home().shown.includes('tower'));
  assert.equal(home().bag.relic, 0);
});
test('a new data-only recipe spends the defined cost, saves and packs with no engine change', () => {
  plans.testBasket = { name: 'Test basket', cost: { wood: 1 } };
  try {
    let s = room([fresh(0)]);
    s = play(s, 0, { type: 'gather' }, 1);
    s = play(s, 0, { type: 'make', id: 'testBasket' }, 1);
    const h = restore(s.homes[0]);
    assert.deepEqual(h.shown, ['testBasket']);
    assert.equal(h.bag.wood, 1);
    assert.deepEqual(play(s, 0, { type: 'toggle', id: 'testBasket' }, 1).homes[0].shown, []);
  } finally {
    delete plans.testBasket;
  }
});
test('catalog references real items and positive costs', () => {
  for (const { meal, find, treat } of Object.values(places))
    for (const id of [meal, find, treat]) assert.ok(items[id]);
  for (const { cost } of Object.values(plans))
    for (const [id, n] of Object.entries(cost))
      assert.ok(items[id] && Number.isInteger(n) && n > 0);
});
