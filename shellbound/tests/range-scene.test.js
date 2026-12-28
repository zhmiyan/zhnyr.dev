import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { fresh } from '../core/save.js';
import { room, view, play } from '../core/play.js';
import { cameraBox } from '../client/ranging.js';
import { fields, babies } from '../content/scouts.js';
import { village } from '../client/scene/deck.js';
import { workshop, discard } from '../client/scene/shapes.js';

test('choosing a passenger renders their own colored model on the owner and visiting deck; rest removes it', () => {
  const kit = workshop(),
    root = new Group();
  const h = fresh(0);
  h.rescues = ['meadow'];
  const s = play(room([h, fresh(0)]), 0, { type: 'rideAlong', id: 'purl' }, 0);
  try {
    for (const [model, guest] of [
      [s.homes[0], false],
      [view(s, 1).peer, true],
    ]) {
      village(root, kit.part, model, guest, 0, 0)(1);
      const rider = root.getObjectByName('hatchling:purl');
      assert.ok(rider, 'Purl must ride the deck');
      assert.equal(rider.userData.tint, babies.purl.shell);
      assert.equal(rider.userData.panel, 'scoutbook');
      assert.ok(rider.getObjectByProperty('isInstancedMesh', true));
      discard(root.children[0]);
    }
    village(root, kit.part, h, false, 0, 0)(1);
    assert.equal(root.getObjectByName('hatchling:purl'), undefined);
  } finally {
    discard(root);
    kit.dispose();
  }
});

test('all six fields render the same ground points as the map and release their instance buffers', async () => {
  const { habitat } = await import('../client/scene/habitat.js');
  const kit = workshop();
  try {
    for (const [place, f] of Object.entries(fields)) {
      const h = fresh(0);
      h.place = place;
      const s = play(room([h]), 0, { type: 'scout', place, after: 0 }, 100);
      const w = view(s, 0).roam,
        me = { x: 2.5, z: -1.7 },
        set = habitat(kit.part, place);
      for (const [width, height, wide] of [
        [390, 844, false],
        [844, 390, true],
      ]) {
        const cam = cameraBox(width, height, me, wide);
        set.frame(width, height, { cam, me, w, i: 0, wide }, 1, 1);
        set.camera.updateMatrixWorld();
        assert.ok(set.scene.getObjectByName('gold-flag'));
        for (const b of f.babies) {
          const n = set.scene.getObjectByName('hatchling:' + b.id);
          assert.ok(n);
          assert.equal(n.position.x, b.x);
          assert.equal(n.position.z, b.z);
          const v = new Vector3(b.x, 0, b.z).project(set.camera),
            expected = cam.project(b);
          assert.ok(Math.abs(((1 + v.x) * width) / 2 - expected.left) < 0.01);
          assert.ok(Math.abs(((1 - v.y) * height) / 2 - expected.top) < 0.01);
        }
      }
      const cam = cameraBox(600, 440, me, false);
      w.players[0].trail = [0, 1];
      w.players[1] = { x: 4, z: 2, trail: [2] };
      for (let k = 0; k < 14; k++) {
        me.x -= 0.2;
        set.frame(600, 440, { cam, me, w, i: 0 }, 3, 0.04);
      }
      const [one, two] = f.babies.map((b) => set.scene.getObjectByName('hatchling:' + b.id));
      assert.ok(one.position.x > me.x && two.position.x > one.position.x, 'line follows the path');
      assert.equal(set.scene.getObjectByName('friend').visible, true);
      w.players[1] = null;
      w.players[0].trail = [1];
      w.safe = [0];
      set.frame(600, 440, { cam, me, w, i: 0 }, 4, 1);
      assert.equal(set.scene.getObjectByName('friend').visible, false);
      assert.ok(one.position.length() < 2);
      let n = 0,
        d = 0;
      set.scene.traverse((o) => {
        if (o.isInstancedMesh) {
          n++;
          o.addEventListener('dispose', () => d++);
        }
      });
      set.dispose();
      assert.ok(n > 0);
      assert.equal(d, n);
    }
  } finally {
    kit.dispose();
  }
});
