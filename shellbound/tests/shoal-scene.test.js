import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { workshop } from '../client/scene/shapes.js';
import { reefs, animals, hulls, waters } from '../content/reef.js';
import { plot } from '../core/tides.js';
import { interiorScene } from '../client/scene/inside.js';
import { fresh } from '../core/save.js';
import { room, view } from '../core/play.js';

test('all dive actors fit the same cell centers as touch markers; moving sub, second kitten and pickup work on each chart', async () => {
  const { ocean } = await import('../client/scene/ocean.js');
  const kit = workshop(),
    box = { left: 16, top: 96, width: 350, height: 250 };
  for (const [key, site] of Object.entries(reefs)) {
    const g = ocean(kit.part, key),
      get = (n) => g.scene.getObjectByName(n);
    const sync = (path, pair) => g.sync({ d: plot(site, path), pair, hull: 'jade' });
    sync([], true);
    g.frame(390, 800, box, 0, 1);
    g.camera.updateMatrixWorld();
    assert.ok(get('co-pilot'));
    for (const k of site.crew) assert.ok(get('friend:' + k));
    const start = get('sub').position.clone(),
      p = start.clone().project(g.camera);
    assert.ok(Math.abs((1 + p.x) * 195 - 16 - ((site.start % 7) + 0.5) * 50) < 0.01);
    assert.ok(Math.abs((1 - p.y) * 400 - 96 - 25) < 0.01);
    if (key === 'bay') {
      sync([2], false);
      g.frame(390, 800, box, 0.1, 0.03);
      assert.ok(get('sub').position.x < start.x && get('sub').position.x > start.x - 1);
      sync([2, 9], false);
      g.frame(390, 800, box, 0.25, 1);
      assert.ok(!get('friend:peach').visible);
      assert.ok(!get('co-pilot'));
    }
    g.dispose();
  }
  kit.dispose();
});
test('all 18 nursery residents swim, change light and release their geometry; the featured one is in a displayed cottage tank', async () => {
  const { nursery } = await import('../client/scene/ocean.js');
  const kit = workshop(),
    g = nursery(kit.part),
    box = { width: 400, height: 304, top: 0, left: 0 };
  for (const [i, id] of Object.keys(animals).entries()) {
    g.sync({ school: [id], water: Object.keys(waters)[i % 3], feed: 0 });
    g.frame(400, 304, box, 0, 1);
    const fish = g.scene.getObjectByName('friend:' + id),
      pos = fish.position.clone();
    g.frame(400, 304, box, 1, 0.04);
    assert.ok(pos.distanceTo(fish.position) > 0.001);
  }
  const keep = view(room([fresh(0)]), 0).inside;
  keep.layout[4] = 'tank';
  keep.swimmer = 'dot';
  const cottage = interiorScene(kit.part);
  cottage.sync(keep);
  assert.ok(cottage.scene.getObjectByName('friend:dot'));
  cottage.dispose();
  let n = 0,
    freed = 0;
  g.scene.traverse((o) => {
    if (o.isInstancedMesh) {
      n++;
      o.addEventListener('dispose', () => freed++);
    }
  });
  g.dispose();
  assert.ok(n > 0);
  assert.equal(freed, n);
  kit.dispose();
});
