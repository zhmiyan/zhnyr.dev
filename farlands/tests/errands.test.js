import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { createPlayer } from '../core/harvest.js';
import { makeWorld } from '../world/terrain.js';
import { chooseBed } from '../client/garden.js';
import { errand } from '../client/errands.js';
import { chart, framing, project } from '../client/chart.js';
import { places, search, status } from '../client/landmarks.js';
const world = makeWorld(vale);
test('the map finds vegetables and shows a personal ready count on the actual south station', () => {
  const me = createPlayer(vale, 'Fern');
  const snap = { me, plots: {}, now: 10 };
  const all = places(vale, chart(vale, world), { marks: () => [] }, snap);
  const place = search(all, 'pumpkin', me.pos)[0];
  assert.equal(place?.s.id, 'honeyfield');
  assert.equal(search(all, 'farm', me.pos)[0]?.s.id, 'honeyfield');
  me.farm = { beds: [{ due: 10, seed: 'radish' }, null, null] };
  assert.match(status(place, snap), /1 ready/);
  for (const [w, h] of [
    [1080, 675],
    [390, 844],
  ]) {
    const pt = project(framing({ w, h }, me.pos, 112), place.s);
    assert.ok(pt.y < h - 97 && pt.x > 0 && pt.x < w - 40);
  }
});
test('the garden opens the ripe requested bed, then the soonest match or bare soil', () => {
  const beds = [{ seed: 'radish', due: 120 }, { seed: 'radish', due: 90 }, null];
  assert.equal(chooseBed(beds, 'radish', 100), 1);
  assert.equal(chooseBed(beds, 'radish', 60), 1);
  assert.equal(chooseBed(beds, 'pumpkin', 100), 2);
  assert.equal(chooseBed(beds, undefined, 100), 1);
  assert.equal(chooseBed(beds, undefined, 60), 2);
  assert.equal(chooseBed([null, null, null], undefined, 100), 0);
});
test('garden orders route from a seed to the harvest and the fire, with no fake ready label', () => {
  const p = createPlayer(vale, 'Sol');
  p.bag.radish = 1;
  const route = () => errand(vale, p, 'pickle', world.sites, {}, 500);
  assert.equal(route().target.id, 'honeyfield');
  assert.equal(route().crop, 'radish');
  assert.match(route().step, /Plant/);
  p.farm = { beds: [{ seed: 'radish', due: 800 }, null, null] };
  assert.match(route().step, /Growing/);
  p.farm.beds[0].due = 500;
  assert.match(route().step, /Harvest/);
  p.bag.radish = 2;
  assert.equal(route().recipe, 'pickle');
  p.bag.pickle = 1;
  assert.equal(route().target.id, 'nell');
});
test('order guidance follows actual stock: ripe ingredient, nearest cooker, then the counter', () => {
  const p = createPlayer(vale, 'Jay');
  const route = (key = 'tea', delays = {}) => errand(vale, p, key, world.sites, delays);
  assert.equal(route().target.id, 'brook');
  assert.notEqual(route('sunberry', { brook: 400 }).target.id, 'brook');
  p.bag.sunberry = 1;
  assert.equal(route().target.id, 'bend');
  p.bag.dewplum = 1;
  assert.equal(route().target.id, 'orchard');
  assert.equal(route().recipe, 'tea');
  p.bag.tea = 1;
  assert.equal(route().target.id, 'nell');
  assert.equal(route().step, 'Deliver');
  p.bag = {};
  p.ledger = { banks: { vale: { dewplum: 2 } } };
  assert.equal(route('dewplum').step, 'Withdraw Dewplum');
  p.bag = { sunberry: 1, bellpear: 1 };
  assert.match(route('tart').step, /Cooking 2/);
  p.xp.cooking = 30;
  assert.equal(route('tart').target.id, 'oven');
});
