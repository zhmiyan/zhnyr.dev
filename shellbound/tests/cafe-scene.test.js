import test from 'node:test';
import assert from 'node:assert/strict';
import { workshop, discard } from '../client/scene/shapes.js';
import { fresh } from '../core/save.js';
import { village } from '../client/scene/deck.js';
import { Group, Vector3 } from 'three';
import { menu, awnings } from '../content/cafe.js';
import { room, view } from '../core/play.js';

test('the menu has 18 visible plates, correct guest, cook and counter, framed in either orientation', async () => {
  const { tearoom } = await import('../client/scene/tearoom.js');
  const kit = workshop();
  try {
    const g = tearoom(kit.part);
    const seen = new Set();
    for (const [ticket, o] of Object.entries(menu)) {
      const tray = { ticket, plate: o.recipe, team: true, awning: 'jade' };
      g.sync(tray);
      assert.ok(g.scene.getObjectByName('guest:' + o.guest));
      assert.ok(g.scene.getObjectByName('helper').visible);
      for (const part of o.recipe) assert.ok(g.scene.getObjectByName('food:' + part));
      for (const [width, height, r] of [
        [390, 844, { width: 358, height: 319, top: 134, left: 16 }],
        [844, 390, { width: 420, height: 281, top: 81, left: 12 }],
      ]) {
        g.frame(width, height, r, 1.3);
        g.camera.updateMatrixWorld();
        g.scene.updateMatrixWorld();
        for (const v of [
          new Vector3(0, 1.45, 0.68),
          new Vector3(-1.46, 1.46, -0.6),
          new Vector3(1.46, 1.46, -0.6),
        ]) {
          const at = v.project(g.camera),
            x = ((at.x + 1) * width) / 2 - r.left,
            y = ((1 - at.y) * height) / 2 - r.top;
          assert.ok(x > 0 && x < r.width && y > 0 && y < r.height);
        }
      }
      seen.add(g.scene.userData.dish);
      g.sync({ ...tray, team: false, plate: [null, null, null] });
      assert.ok(!g.scene.getObjectByName('helper').visible);
      assert.ok(!g.scene.getObjectByName('food:' + o.recipe[0]));
    }
    assert.equal(seen.size, 18);
    let loaded = 0,
      released = 0;
    g.scene.traverse((o) => {
      if (o.isInstancedMesh) {
        loaded++;
        o.addEventListener('dispose', () => released++);
      }
    });
    g.dispose();
    assert.ok(loaded);
    assert.equal(loaded, released);
  } finally {
    kit.dispose();
  }
});
test('the café awning recolors the placed tea shop on both decks and the chef hat fits Puddle', () => {
  const root = new Group(),
    kit = workshop(),
    h = fresh(0);
  h.hat = 'chef';
  h.shown = ['tent'];
  h.positions = { tent: 'west' };
  try {
    for (const awning of Object.keys(awnings)) {
      h.cafe.awning = awning;
      for (const v of [h, view(room([h, fresh(0)]), 1).peer]) {
        village(root, kit.part, v, v !== h, 0, 0)(1);
        assert.ok(root.getObjectByName('hat:chef'));
        const tent = root.getObjectByName('piece:tent');
        assert.equal(tent.userData.tint, awnings[awning].tint);
        discard(root.children[0]);
      }
    }
  } finally {
    kit.dispose();
  }
});
