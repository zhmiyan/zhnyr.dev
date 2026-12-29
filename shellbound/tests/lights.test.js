import assert from 'node:assert/strict';
import test from 'node:test';
import { islands, ports, rings } from '../content/sky.js';
import { pattern, strike, suggest, allLit, optimal } from '../core/sun.js';
test('seven beacons have distinct playable boards with reversible taps and a shortest hint after every mistake', () => {
  const keys = Object.keys(islands),
    unique = new Set();
  assert.equal(keys.length, 7);
  assert.equal(ports.length, 6);
  assert.equal(rings.length, 18);
  for (const k of keys) {
    const start = pattern(k);
    assert.notEqual(start, allLit);
    unique.add(start);
    assert.ok(optimal(k) >= 2);
    let n = 0,
      v = start;
    while (v !== allLit && n < 10) {
      v = strike(k, v, suggest(k, v));
      n++;
    }
    assert.equal(v, allLit);
    assert.equal(n, optimal(k));
    for (let j = 0; j < 9; j++) {
      let a = strike(k, start, j);
      assert.equal(strike(k, a, j), start);
      for (let z = 0; z < 10 && a !== allLit; z++) a = strike(k, a, suggest(k, a));
      assert.equal(a, allLit);
    }
    assert.throws(() => strike(k, start, 9));
    assert.throws(() => strike(k, start, NaN));
  }
  assert.equal(unique.size, keys.length);
});
