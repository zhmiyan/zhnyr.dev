import test from 'node:test';
import assert from 'node:assert/strict';
import { tailor, fabric } from '../client/tailor.js';
import { current } from '../core/threads.js';
import { vale } from '../content/vale.js';
const base = current(vale, { xp: {}, found: [] });
function pattern(hat = 'bare', back = 'none') {
  const calls = [],
    look = { ...base, hat, back };
  const shapes = {
    add(shape, tint, ...coords) {
      assert.ok(tint);
      assert.ok(coords.every(Number.isFinite));
      calls.push([shape, tint, ...coords]);
      return this;
    },
  };
  tailor(shapes, look, fabric(vale, look));
  return calls;
}
test('the parcel pack, copper coronet and earned plume have distinct wearable geometry', () => {
  const plain = pattern();
  for (const part of [pattern('bare', 'parcel'), pattern('plume'), pattern('coronet')])
    assert.ok(part.length > plain.length);
  assert.notDeepEqual(pattern('coronet'), pattern('plume'));
});
test('flower bonnet and the harvest basket have their own visible geometry', () => {
  assert.ok(pattern('bloom').length > pattern('straw').length);
  assert.ok(pattern('bare', 'bushel').length > pattern('bare', 'pack').length);
  assert.notDeepEqual(pattern('bloom'), pattern('angler'));
});
test('the fishing journal rewards are modeled separately from the free clothing', () => {
  assert.ok(pattern('angler').length > pattern().length);
  assert.ok(pattern('bare', 'fin').length > pattern().length);
  assert.notDeepEqual(pattern('angler'), pattern('straw'));
  assert.notDeepEqual(pattern('bare', 'fin'), pattern('bare', 'cape'));
});
