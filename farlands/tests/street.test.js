import test from 'node:test';
import assert from 'node:assert/strict';
import { vale as b } from '../content/vale.js';
import { validate } from '../core/harvest.js';
import { makeWorld, key, height } from '../world/terrain.js';
import { shape, fit, fixtures } from '../world/street.js';
const lots = b.workshop.lots,
  lot = lots.find((l) => l.id === 'birch');
test('the street avoids fruit, supports a public stove and blocks the same seam on both sides', () => {
  const map = makeWorld(b),
    tile = { base: 'pine', piece: { part: 'wall', turn: 0, dye: 'clay' } };
  for (const l of lots) {
    assert.ok(map.sites.every((s) => Math.abs(s.x - l.x) > 3.5 || Math.abs(s.z - l.z) > 3.5));
    assert.equal(height(l.x - 2, l.z + 2), height(l.x, l.z));
  }
  const row = {
    rev: 2,
    tiles: [null, tile, null, { ...tile, piece: { part: 'stove', turn: 1, dye: 'pine' } }],
  };
  const edge = shape(b, lot, 1, tile.piece),
    stove = shape(b, lot, 3, row.tiles[3].piece);
  assert.equal(stove.w, b.workshop.parts.stove.d);
  assert.equal(fixtures(b, lot, row)[0].kind, 'stove');
  assert.notEqual(key(edge.x - 0.4, edge.z), key(edge.x + 0.4, edge.z));
  map.applyPlots({ birch: row });
  for (const x of [edge.x - 0.4, edge.x + 0.4]) assert.equal(map.canStand(x, edge.z), false);
  assert.equal(map.canStand(stove.x, stove.z), false);
  const recovered = map.recover(stove);
  assert.ok(map.canStand(recovered.x, recovered.z));
  assert.ok(!fit(stove, { x: lot.x, z: lot.z }));
  map.applyPlots({});
  assert.equal(map.canStand(edge.x, edge.z), true);
});
test('authored prices, footprints and overlapping neighbors fail at startup', () => {
  for (const change of [
    (w) => (w.parts.wall.cost = -1),
    (w) => w.lots.push({ ...w.lots[0], id: 'test' }),
    (w) => (w.parts.stove.w = 8),
    (w) => (w.parts.bench.action = 'oops'),
  ]) {
    const copy = structuredClone(b);
    change(copy.workshop);
    assert.throws(() => validate(copy));
  }
});
import * as street from '../world/street.js';
test('tap selection maps the displayed ground to the same logical tile, and ignores margins', () => {
  assert.equal(typeof street.projectedCell, 'function');
  const points = Array.from({ length: 9 }, (_, i) => ({
    x: 0.3 + 0.2 * (i % 3) + 0.05 * Math.floor(i / 3),
    y: 0.3 + 0.2 * Math.floor(i / 3) - 0.02 * (i % 3),
  }));
  for (const [i, p] of points.entries()) assert.equal(street.projectedCell(points, p), i);
  assert.equal(street.projectedCell(points, { x: -0.2, y: 0.6 }), -1);
});
