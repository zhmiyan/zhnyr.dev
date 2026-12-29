import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3, Raycaster } from 'three';
import { fresh } from '../core/save.js';
import { view, room } from '../core/play.js';
import { pieces, themes, tokens, poses } from '../content/nook.js';
import { places } from '../content/world.js';
import { workshop, discard } from '../client/scene/shapes.js';
import { cottage } from '../client/scene/cottage.js';

test('the physical cottage opens its interior without displacing the Build dock', () => {
  const root = new Group(),
    kit = workshop();
  try {
    cottage(root, kit.part);
    assert.equal(root.children[0].userData.panel, 'nook');
  } finally {
    discard(root);
    kit.dispose();
  }
});
test('six touch anchors align in phone and wide mode; furnished room, visitor, every sky window, dragon and toys dispose cleanly', async () => {
  const { interiorScene } = await import('../client/scene/inside.js');
  const { stations, pin } = await import('../client/roomframe.js');
  const kit = workshop(),
    g = interiorScene(kit.part),
    find = (n) => g.scene.getObjectByName(n);
  const data = {
    ...view(room([fresh(0)]), 0).inside,
    poses: ['wave', 'cocoa'],
    gifts: Object.keys(tokens),
    pet: 'grove',
    dragon: 'reed',
    rank: 2,
  };
  try {
    g.sync(data);
    assert.ok(find('guest-cat'));
    assert.ok(find('dragon:reed'));
    assert.ok(find('indoor-pet'));
    for (const k of Object.keys(tokens)) assert.ok(find('gift:' + k));
    for (const [w, h, left, top, width] of [
      [390, 844, 12, 202, 366],
      [976, 644, 26, 75, 591],
      [568, 320, 5, 78, 264],
    ]) {
      const box = { left, top, width, height: width * 0.76 };
      g.frame(w, h, box, 0, 1);
      g.camera.updateMatrixWorld();
      for (const [i, [x, z]] of stations.entries()) {
        const a = pin(i),
          p = new Vector3(x, 0.48, z).project(g.camera);
        assert.ok(Math.abs(((1 + p.x) * w) / 2 - (left + a.x * width)) < 0.1);
        assert.ok(Math.abs(((1 - p.y) * h) / 2 - (top + a.y * box.height)) < 0.1);
        for (let j = 0; j < i; j++) {
          const b = pin(j);
          assert.ok(
            Math.abs(a.x - b.x) * width > 44 || Math.abs(a.y - b.y) * width * 0.76 > 44,
            `crowded ${i} vs ${j}`,
          );
        }
      }
    }
    for (const [i, id] of Object.keys(pieces).entries()) {
      const theme = Object.keys(themes)[i % 4],
        place = Object.keys(places)[i % 6],
        pose = Object.keys(poses)[i % 4];
      g.sync({
        ...data,
        theme,
        place,
        poses: [pose, null],
        night: !!(i % 2),
        layout: [id, null, null, null, null, null],
      });
      g.frame(800, 600, { left: 0, top: 0, width: 700, height: 532 }, 1, 1);
      assert.ok(find('decor:' + id));
      assert.ok(!find('guest-cat'));
      assert.ok(find('window:' + place));
      assert.ok(find('theme:' + theme));
    }
    let count = 0,
      freed = 0;
    g.scene.traverse((o) => {
      if (o.isInstancedMesh) {
        count++;
        o.addEventListener('dispose', () => freed++);
      }
    });
    g.dispose();
    assert.ok(count > 0);
    assert.equal(count, freed);
  } finally {
    kit.dispose();
  }
});

test('the fire stays in view behind the starting bookcase at the same angle as a souvenir', async () => {
  const { interiorScene } = await import('../client/scene/inside.js');
  const kit = workshop(),
    g = interiorScene(kit.part);
  try {
    g.sync(view(room([fresh(0)]), 0).inside);
    g.frame(1250, 950, { left: 0, top: 0, width: 1250, height: 950 }, 0, 1);
    g.camera.updateMatrixWorld();
    g.scene.updateMatrixWorld();
    const hearth = g.scene.getObjectByName('hearth');
    const flame = hearth.localToWorld(new Vector3(0, 1, 0.47));
    const ray = new Raycaster();
    ray.setFromCamera(flame.project(g.camera), g.camera);
    const hit = ray.intersectObjects(g.scene.children, true)[0];
    assert.equal(hit.object.parent.name, 'hearth', 'fire must be visible');
  } finally {
    g.dispose();
    kit.dispose();
  }
});
