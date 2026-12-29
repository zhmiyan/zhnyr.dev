import test from 'node:test';
import assert from 'node:assert/strict';
import { lakes, chart } from '../content/moon.js';
import { castOff, glide, guide, sail, directions, limit } from '../core/pond.js';
test('sweep a star without stopping, tie up at a lotus and bring all three stars to the lantern', () => {
  const lake = lakes.ripple,
    b = castOff(lake);
  assert.equal(b.at, 25);
  assert.equal(b.stars, 0);
  const move = glide(lake, b, 'N');
  assert.deepEqual(move.trail, [19, 13, 7]);
  assert.equal(move.stars, 1 << lake.stars.indexOf(13));
  assert.equal(move.at, 7);
  assert.equal(glide(lake, move, 'N'), null);
  assert.equal(sail(lake, 'NS').done, false);
  assert.equal(sail(lake, 'NESW').done, true);
  assert.equal(guide(lake, b).length, 4);
  assert.throws(() => sail(lake, 'NN'));
  assert.throws(() => sail(lake, 'NESWE'));
});

import { pond } from '../content/moon.js';
test('currents turn in mid-slide, whirlpools teleport once and stop; loops and edges cannot hang a ferry', () => {
  const lake = pond('lab', 'moth', 5, ['D.*v..', '...@..', '...*..', '......', '.>v..#', '@^<.#*']);
  const a = sail(lake, 'E');
  assert.deepEqual(a.trail, [1, 2, 3, 9, 30]);
  assert.equal(a.stars, 1);
  assert.equal(glide(lake, a, 'E'), null);
  assert.equal(glide(lake, a, 'W'), null);
  assert.equal(glide(lake, castOff(lake), 'constructor'), null);
  assert.equal(guide(lake, { at: 35, stars: 0 }), null);
  assert.throws(() => sail(lake, 'NS'.repeat(limit)));
});

test('twelve lanterns: distinct shores with true par, usable special tiles and a way home from every legal push', () => {
  assert.equal(chart.length, 12);
  for (const id of chart) {
    const p = lakes[id],
      start = castOff(p),
      path = guide(p, start);
    assert.match(p.cells, /^[D.*#@+<>^v]{36}$/);
    assert.equal(p.stars.length, 3);
    assert.equal(p.cells.split('D').length, 2);
    assert.ok([0, 2].includes(p.gates.length));
    assert.equal(path?.length, p.par, id);
    assert.ok(sail(p, path).done);
    const queue = [start],
      seen = new Set(),
      touched = new Set();
    for (const b of queue) {
      const key = b.at * 8 + b.stars;
      if (seen.has(key)) continue;
      seen.add(key);
      assert.notEqual(guide(p, b), null, `${id} stranded ${b.at}`);
      for (const dir of directions) {
        const m = glide(p, b, dir);
        if (m) {
          queue.push(m);
          for (const k of m.trail) touched.add(k);
        }
      }
    }
    for (const [k, t] of [...p.cells].entries())
      if ('@+<>^v'.includes(t)) assert.ok(touched.has(k), `${id} unused ${k}`);
  }
});
