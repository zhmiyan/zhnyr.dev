const {test} = require('node:test');
const assert = require('node:assert/strict');
const sprite = require('../sprite.js');

test('the pixel rose stays sparse and upright with a single line for the stem', () => {
  assert.equal(typeof sprite.cells, 'function', 'Need a flat pixel sprite');
  const frames = new Set();
  for (let k = 0; k < 96; k++) {
    const cells = sprite.cells(k / 96);
    assert.ok(cells.length >= 175 && cells.length < 520);
    assert.ok(cells.every(p => Number.isInteger(p.x) && Number.isInteger(p.y)));
    assert.ok(cells.every(p => p.x >= -15 && p.x <= 15 && p.y >= 0 && p.y <= 39));
    assert.equal(new Set(cells.map(p => `${p.x},${p.y}`)).size, cells.length);
    assert.equal(new Set(cells.map(p => p.digit)).size, 10);
    const stem = cells.filter(p => p.y > 20);
    assert.ok(stem.length >= 15 && stem.every(p => Math.abs(p.x) <= 1));
    assert.ok(new Set(stem.map(p => p.digit)).size >= 7, 'avoid repeated columns of the same digit');
    assert.ok(new Set(stem.map(p => p.x)).size > 1, 'slight bend instead of a straight stick');
    assert.equal(new Set(stem.map(p => p.y)).size,stem.length);
    frames.add(JSON.stringify(cells.map(p => [p.x,p.y,p.color])));
  }
  assert.ok(frames.size > 80);
  assert.deepEqual(sprite.cells(0),sprite.cells(1));
});

test('the stepped outer petals change silhouette as the rose turns', () => {
  const profiles = new Set();
  for (let k = 0; k < 24; k++) {
    const frame = sprite.cells(k / 24);
    profiles.add(Array.from({ length: 18 }, (_, y) => {
      const xs = frame.filter(p => p.y === y).map(p => p.x);
      return `${Math.min(...xs)}:${Math.max(...xs)}`;
    }).join(','));
  }
  assert.ok(profiles.size >= 12);
});
