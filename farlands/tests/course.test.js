import test from 'node:test';
import assert from 'node:assert/strict';
import { vale } from '../content/vale.js';
import { makeWorld } from '../world/terrain.js';
import { reachable } from '../world/village.js';
import { distance } from '../core/harvest.js';
import { chart } from '../client/chart.js';
import { course, arrived, guide, length } from '../client/course.js';
const w = makeWorld(vale),
  index = chart(vale, w),
  spawn = vale.region.spawn;
function inspect(path, to) {
  assert.ok(path.length, `No course: ${to.name}`);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const n = Math.ceil(distance(a, b) / 0.05);
    for (let j = 1; j <= n; j++) {
      const x = a.x + ((b.x - a.x) * j) / n,
        z = a.z + ((b.z - a.z) * j) / n;
      assert.ok(w.canStand(x, z), `${to.name} blocked at ${x},${z}`);
    }
  }
  assert.ok(arrived(vale, path.at(-1), to));
  if (to.actions && to.kind !== 'plot') assert.ok(reachable(path.at(-1), to));
}
test('courses enter the actual inn door and stop on deck; never cut across water, wells or station solids', () => {
  for (const s of [...vale.stations, ...vale.workshop.lots, index.get('mill'), index.get('bend')])
    inspect(course(w, vale, spawn, s), s);
  const a = index.get('reed'),
    b = index.get('lily');
  const path = course(w, vale, a, b);
  inspect(path, b);
  assert.ok(path.length > 2);
  assert.ok(length(path) > distance(a, b));
  const inn = course(w, vale, { x: -6, z: -29 }, index.get('mara'));
  inspect(inn, index.get('mara'));
  assert.ok(inn.some((p) => p.z > -17));
});
test('a course can be rejoined from off the route and is recomputed after a change to the public street', () => {
  const nav = guide(w, vale),
    b = index.get('lily');
  const lane = { x: 14, z: 2.4 };
  const old = nav(lane, b, {});
  inspect(old, b);
  const a = { x: -14, z: -7 };
  assert.ok(w.canStand(a.x, a.z));
  const path = nav(a, b, {});
  assert.deepEqual(path[0], a);
  inspect(path, b);
  const l = index.get('alder');
  const home = {
    alder: { rev: 2, cottage: { front: false, bedroom: false }, tiles: Array(9).fill(null) },
  };
  w.applyPlots(home);
  try {
    const route = nav({ x: 13, z: -9 }, l, home);
    inspect(route, l);
    assert.ok(route.at(-1).z > 0);
    assert.equal(nav(spawn, null, home).length, 0);
  } finally {
    w.applyPlots({});
  }
});
test('a long course does not rescan every earlier prefix at every grid step', () => {
  for (const dest of [
    { x: -100, z: 0 },
    { x: 100, z: 10 },
  ]) {
    const point = { ...w.recover(dest), kind: 'mark', id: 'pin:1', reach: 1.1 };
    let calls = 0;
    const count = {
      canStand(x, z) {
        calls++;
        return w.canStand(x, z);
      },
    };
    inspect(course(count, vale, spawn, point), point);
    assert.ok(calls < 40000, `Unbounded map work: ${calls} collision probes`);
  }
});
test('a saved point in blocked terrain never generates an impossible finish', () => {
  const from = { x: 0, z: 6 };
  const pt = { kind: 'mark', id: 'pin:1', name: 'Lily', x: -20, z: 5, reach: 1.1 };
  assert.deepEqual(course(w, vale, from, pt), []);
  const remote = { ...pt, x: 70, z: -45 };
  const dest = { ...remote, ...w.recover(remote) };
  inspect(course(w, vale, spawn, dest), dest);
});
