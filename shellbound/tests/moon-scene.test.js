import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { chart, lakes, spirits } from '../content/moon.js';
import { sail, guide, castOff } from '../core/pond.js';
import { fresh } from '../core/save.js';
import { workshop, discard } from '../client/scene/shapes.js';
import { village } from '../client/scene/deck.js';
import { view, room } from '../core/play.js';
const boat = (lake, path, pair = false) => ({ lake, pair, path, pos: sail(lakes[lake], path) });
test('all lakes stay under their touch grid and release their mesh batches', async () => {
  const { moonpond } = await import('../client/scene/moonpond.js');
  const kit = workshop();
  try {
    for (const id of chart) {
      const g = moonpond(kit.part, id);
      g.sync(boat(id, ''));
      for (const [w, h, left, top, width] of [
        [390, 844, 18, 170, 354],
        [968, 567, 40, 39, 496],
      ]) {
        g.frame(w, h, { left, top, width, height: width }, 0, 1);
        g.camera.updateMatrixWorld();
        for (let k = 0; k < 36; k++) {
          const pt = g.anchor(k).project(g.camera),
            x = ((pt.x + 1) * w) / 2,
            y = ((1 - pt.y) * h) / 2;
          assert.ok(Math.abs(x - left - (width * ((k % 6) + 0.5)) / 6) < 0.1);
          assert.ok(Math.abs(y - top - (width * (Math.floor(k / 6) + 0.5)) / 6) < 0.1);
        }
      }
      let batches = 0,
        disposed = 0;
      g.scene.traverse((o) => {
        if (o.isInstancedMesh) {
          batches++;
          o.addEventListener('dispose', () => disposed++);
        }
      });
      g.dispose();
      assert.ok(batches);
      assert.equal(batches, disposed);
    }
  } finally {
    kit.dispose();
  }
});
test('the paper boat carries both kittens, moves through a star, rewinds, and snaps when motion is reduced', async () => {
  const { moonpond } = await import('../client/scene/moonpond.js');
  const kit = workshop();
  const g = moonpond(kit.part, 'ripple');
  const frame = (dt) => g.frame(480, 640, { left: 20, top: 80, width: 440, height: 440 }, 1, dt);
  const model = (name) => g.scene.getObjectByName(name);
  try {
    g.sync(boat('ripple', '', true));
    frame(1);
    assert.ok(model('ginger').visible);
    assert.ok(model('sapphire').visible);
    const boatMesh = model('origami');
    const z = boatMesh.position.z;
    g.sync(boat('ripple', 'N', true));
    frame(0.08);
    assert.ok(boatMesh.position.z < z && boatMesh.position.z > g.anchor(7).z);
    frame(1);
    assert.ok(!model('star:13').visible);
    assert.equal(g.scene.userData.pond, 'ripple:7');
    g.sync(boat('ripple', ''));
    frame(1);
    assert.ok(!model('ginger').visible);
    assert.equal(boatMesh.position.z, z);
    assert.ok(model('star:13').visible);
    g.sync(boat('ripple', 'NESW'));
    frame(1);
    assert.ok(model('celebrate').visible);
  } finally {
    g.dispose();
    kit.dispose();
  }
});
test('every crowned spirit floats for both neighbors alongside a rider and pennant', () => {
  const kit = workshop(),
    root = new Group(),
    h = fresh(0);
  h.rider = 'purl';
  h.derby.flag = 'meadow';
  try {
    for (const id of Object.keys(spirits)) {
      h.moon.spirit = id;
      h.moon.routes = Object.fromEntries(
        chart
          .filter((k) => lakes[k].spirit === id)
          .map((k) => [k, guide(lakes[k], castOff(lakes[k]))]),
      );
      for (const [other, home] of [
        [false, h],
        [true, view(room([h, fresh(0)]), 1).peer],
      ]) {
        const animate = village(root, kit.part, home, other, 0, 0);
        const friend = root.getObjectByName('sky:' + id);
        assert.ok(friend);
        assert.ok(friend.userData.crown);
        assert.equal(friend.userData.panel, 'atlas');
        assert.ok(root.getObjectByName('hatchling:purl'));
        assert.ok(root.getObjectByName('gold-pennant'));
        animate(0.2);
        const start = friend.position.clone();
        animate(1.1);
        assert.ok(start.distanceTo(friend.position) > 0.02);
        discard(root.children[0]);
      }
    }
  } finally {
    kit.dispose();
  }
});
