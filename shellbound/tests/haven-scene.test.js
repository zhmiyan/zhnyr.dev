import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { workshop } from '../client/scene/shapes.js';
import { regions, fields } from '../content/scouts.js';
const anchor = (g, w, h, k) => {
  const v = g.scene
    .getObjectByName('lot:' + k)
    .localToWorld(new Vector3(0, 0.5, 0))
    .project(g.camera);
  return [((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2];
};
test('the touch grid and world share six centers in both orientations; close-up centers the selected cottage', async () => {
  const { planter } = await import('../client/scene/planter.js');
  const kit = workshop();
  const g = planter(kit.part);
  const selected = 'peak';
  g.sync({ selected, model: {}, zoom: false, night: false });
  try {
    for (const [cols, rows] of [
      [3, 2],
      [2, 3],
    ]) {
      const rect = { left: 41, top: 68, width: cols * 200, height: rows * 172 },
        width = rect.width + 82,
        height = rect.height + 266;
      g.frame(width, height, rect, 0, 1);
      g.camera.updateMatrixWorld();
      g.scene.updateMatrixWorld();
      regions.forEach((k, i) => {
        const [x, y] = anchor(g, width, height, k);
        assert.ok(Math.abs(x - rect.left - ((i % cols) + 0.5) * 200) < 0.01, k);
        assert.ok(Math.abs(y - rect.top - (Math.floor(i / cols) + 0.5) * 172) < 0.01, k);
      });
    }
    g.sync({ selected, model: {}, zoom: true, night: true });
    g.frame(400, 800, { left: 10, top: 103, width: 380, height: 326.8 }, 1, 1);
    g.camera.updateMatrixWorld();
    g.scene.updateMatrixWorld();
    const [x, y] = anchor(g, 400, 800, selected);
    assert.ok(Math.abs(x - 200) < 0.01 && Math.abs(y - 266.4) < 0.01);
    assert.equal(g.scene.getObjectByName('lot:lake').visible, false);
  } finally {
    g.dispose();
    kit.dispose();
  }
});

test('only built plots house snails, changes rebuild one lot, all three styles, lit props and cleanup', async () => {
  const { planter } = await import('../client/scene/planter.js');
  const kit = workshop(),
    g = planter(kit.part);
  const model = {},
    rect = { left: 0, top: 0, width: 600, height: 344 };
  const update = (selected = 'lake', night = false) => {
    g.sync({ model, selected, night, zoom: false });
    g.frame(600, 620, rect, 1, 0.12);
  };
  const find = (n) => g.scene.getObjectByName(n);
  const styles = ['cap', 'nut', 'bell'];
  let watched = 0,
    released = 0;
  function watch() {
    g.scene.traverse((o) => {
      if (o.isInstancedMesh && !o.userData.watching) {
        o.userData.watching = true;
        watched++;
        o.addEventListener('dispose', () => released++);
      }
    });
  }
  try {
    update();
    watch();
    assert.ok(find('lily-pond'));
    assert.equal(find('hatchling:pea'), undefined);
    for (const [i, k] of regions.entries())
      model[k] = { roof: styles[i % 3], gifts: {}, wet: false };
    update();
    watch();
    for (const [i, k] of regions.entries()) {
      const lot = find('lot:' + k);
      assert.ok(lot.getObjectByName('roof:' + styles[i % 3]));
      for (const b of fields[k].babies)
        assert.equal(lot.getObjectByName('hatchling:' + b.id).userData.tint, b.shell);
    }
    const snail = find('hatchling:purl'),
      old = snail.position.clone(),
      lake = find('hatchling:skip');
    const day = g.scene.background.getHex();
    update('peak', true);
    assert.strictEqual(snail, find('hatchling:purl'));
    assert.notEqual(g.scene.background.getHex(), day);
    g.frame(600, 620, rect, 4, 0.05);
    assert.ok(snail.position.distanceTo(old) > 0.02);
    model.meadow.wet = true;
    model.meadow.gifts = { pea: 'self', purl: 'guest', rosie: 'self' };
    update();
    watch();
    assert.strictEqual(lake, find('hatchling:skip'));
    assert.notStrictEqual(snail, find('hatchling:purl'));
    assert.ok(find('welcome:meadow'));
    assert.ok(find('bloom:meadow'));
    assert.equal(find('welcome:lake'), undefined);
    delete model.meadow;
    update();
    watch();
    assert.equal(find('hatchling:purl'), undefined);
    assert.ok(released > 0);
  } finally {
    g.dispose();
    kit.dispose();
  }
  assert.equal(released, watched);
});
