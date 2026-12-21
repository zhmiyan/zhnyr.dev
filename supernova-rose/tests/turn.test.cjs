const test = require('node:test');
const assert = require('node:assert/strict');
const { makeRose, project } = require('../geometry.js');
const { petals, stem } = makeRose();

test('rightmost petal travels toward the viewer, left, behind and back clockwise', () => {
  const tip = petals.reduce((r, p) => p.x > r.x ? p : r);
  const views = [0, 1, 2, 3, 4].map(k => project(tip, k * Math.PI / 2));
  assert.ok(views[0].x > 19 && views[2].x < -19);
  assert.ok(views[1].z > views[3].z + 30);
  assert.ok(views[1].y > views[3].y + 5);
  assert.ok(Math.abs(views[0].x - views[4].x) < 1e-8);
});

test('the stem stays narrow without leaves or branches, meeting the flower on axis', () => {
  assert.ok(stem.length > 0 && stem.length < 110);
  assert.ok(stem.every(p => Math.hypot(p.x, p.z) < 2 && p.ink >= 10 && p.ink < 20));
  assert.ok(Math.max(...stem.map(p => p.y)) >= 0 && Math.min(...stem.map(p => p.y)) < -50);
  assert.ok(Math.hypot(stem[0].x, stem[0].z) < .01);
});

test('the upright bloom fits inside the frame and depth bins at every angle', () => {
  for (const p of petals) {
    const radius = Math.hypot(p.x, p.z);
    const high = project({x:0, y:p.y, z:-radius}, 0);
    const low = project({x:0, y:p.y, z:radius}, 0);
    assert.ok(radius < 31 && high.y >= 2 && low.y < 49);
    assert.ok(Number.isInteger(p.ink) && p.ink >= 0 && p.ink < 10);
  }
});
