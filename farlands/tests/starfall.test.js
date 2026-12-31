import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { makeWorld, height } from '../world/terrain.js';
import { createPlayer, distance } from '../core/harvest.js';
import { reachable } from '../world/village.js';
import { chart } from '../client/chart.js';
import { places, search, status } from '../client/landmarks.js';
import { course } from '../client/course.js';
import { errand } from '../client/errands.js';
const w = makeWorld(vale),
  spawn = vale.region.spawn,
  sites = vale.stations.filter((s) => s.actions.includes('quarry'));
test('the cut sinks below the valley, is solid at the faces and has a path to every vein and the wheel', () => {
  assert.equal(sites.length, 4);
  assert.ok(height(-7, 34) < height(-7, 20) - 1.8);
  for (const s of sites) {
    assert.ok(w.sites.every((p) => distance(p, s) > 5));
    assert.ok(!w.canStand(s.x, s.z));
    const old = w.recover(s);
    assert.ok(w.canStand(old.x, old.z) && reachable(old, s));
    const path = course(w, vale, spawn, s);
    assert.ok(path.length > 1 && reachable(path.at(-1), s), s.id);
  }
  for (const [x, z, id] of [
    [-4, 31.5, 'dawn'],
    [-9.5, 32, 'tide'],
    [-8, 38.5, 'gloam'],
    [-4, 39.3, 'wheel'],
  ]) {
    assert.ok(w.canStand(x, z));
    assert.deepEqual(
      sites.filter((s) => reachable({ x, z }, s)).map((s) => s.id),
      [id],
    );
  }
});
test('Nell and the map follow each material via bank, seam and Facet House; a cut gem is not a fish or a meal', () => {
  const me = createPlayer(vale, 'Moss'),
    state = { me, plots: {}, now: 100, delays: {} };
  const all = places(vale, chart(vale, w), { marks: () => [] }, state);
  assert.equal(all.filter((x) => x.tab === 'quarry').length, 4);
  const match = (q) => search(all, q, me.pos)[0];
  assert.equal(match('sapphire').s.id, 'tide');
  assert.equal(match('refining').s.id, 'wheel');
  assert.match(status(match('Amethyst'), state), /Mining 2/);
  const route = (k) => errand(vale, me, k, w.sites, {});
  assert.equal(route('sunrock').target.id, 'dawn');
  assert.equal(route('sunstone').target.id, 'dawn');
  assert.match(route('amethyst').step, /Mining 2/);
  me.ledger = { banks: { vale: { sunrock: 2 } } };
  assert.equal(route('sunstone').withdraw, 'sunrock');
  me.bag.sunrock = 2;
  assert.equal(route('sunstone').target.id, 'wheel');
  assert.equal(route('sunstone').seam, 'dawn');
  me.bag.sunstone = 1;
  assert.equal(route('sunstone').step, 'Deliver');
});
