import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { fresh } from '../core/save.js';
import { view, room } from '../core/play.js';
import { village } from '../client/scene/deck.js';
import { workshop, discard } from '../client/scene/shapes.js';
import { tracks, circuits, racers } from '../content/derby.js';

test('earned pennants mount above the deck for both viewers, and pack without affecting the rider', () => {
  const h = fresh(0),
    root = new Group(),
    kit = workshop();
  h.rescues = ['meadow'];
  h.rider = 'purl';
  try {
    for (const id of [...circuits, null]) {
      h.derby.flag = id;
      for (const [home, other] of [
        [h, false],
        [view(room([h, fresh(0)]), 1).peer, true],
      ]) {
        const move = village(root, kit.part, home, other, 0, 0);
        move(0.5);
        const flag = root.getObjectByName('gold-pennant');
        if (id) {
          assert.ok(flag, 'fly a Derby pennant');
          assert.equal(flag.userData.color, tracks[id].flag);
          assert.equal(flag.userData.panel, 'cups');
          assert.ok(flag.position.y > 2);
          const angle = flag.rotation.y;
          move(1.8);
          assert.notEqual(flag.rotation.y, angle);
        } else assert.equal(flag, undefined);
        assert.ok(root.getObjectByName('hatchling:purl'));
        discard(root.children[0]);
      }
    }
  } finally {
    discard(root);
    kit.dispose();
  }
});

const racer = (racer, meters) => ({ racer, meters });
const lens = (course, leg, a, b, finish = false) => ({
  course,
  leg,
  id: 1,
  you: racer('sprig', a),
  them: racer('purl', b),
  finish,
});
const wide = { left: 50, top: 150, width: 840, height: 258 },
  tall = { left: 14, top: 115, width: 320, height: 370 },
  short = { left: 11, top: 136, width: 250, height: 158 };
test('all six 3D courses keep even a long lead inside the lens; moving, review and reduced motion land at the same splits', async () => {
  const { speedway } = await import('../client/scene/speedway.js');
  const kit = workshop();
  try {
    for (const id of circuits) {
      const g = speedway(kit.part, id);
      const inspect = (n) => g.scene.getObjectByName(n);
      g.sync(lens(id, 0, 0, 0));
      g.frame(948, 636, wide, 0, 1);
      assert.equal(inspect('hatchling:sprig').userData.tint, racers.sprig.shell);
      const me = inspect('lane:you'),
        friend = inspect('lane:them');
      assert.notEqual(me.position.z, friend.position.z);
      const x = me.position.x;
      g.sync(lens(id, 1, 6, 2));
      g.frame(948, 636, wide, 0.05, 0.05);
      const mid = me.position.x;
      assert.ok(mid > x);
      for (let j = 1; j < 28; j++) g.frame(948, 636, wide, 0.05 + j * 0.05, 0.05);
      const end = me.position.x;
      assert.ok(end > mid && end > friend.position.x);
      g.sync(lens(id, 7, 8, 38, true));
      g.frame(948, 636, wide, 2, 1);
      assert.ok(friend.position.x > me.position.x);
      assert.equal(inspect('confetti').visible, true);
      for (const rect of [wide, tall, short]) {
        const w = rect.width + rect.left * 2,
          h = rect.height + rect.top + 190;
        g.frame(w, h, rect, 2.4, 1);
        g.camera.updateMatrixWorld();
        g.scene.updateMatrixWorld();
        for (const actor of [me, friend]) {
          const pt = actor.localToWorld(new Vector3(0, 0.6, 0)).project(g.camera),
            left = ((1 + pt.x) * w) / 2 - rect.left,
            top = ((1 - pt.y) * h) / 2 - rect.top;
          assert.ok(
            left >= 0 && left <= rect.width && top >= 0 && top <= rect.height,
            `${id}: ${left},${top}`,
          );
        }
      }
      g.sync(lens(id, 1, 6, 2));
      g.frame(948, 636, wide, 3, 1);
      assert.equal(me.position.x, end);
      assert.equal(inspect('confetti').visible, false);
      let total = 0,
        disposed = 0;
      g.scene.traverse((o) => {
        if (o.isInstancedMesh) {
          total++;
          o.addEventListener('dispose', () => disposed++);
        }
      });
      g.dispose();
      assert.ok(total);
      assert.equal(total, disposed);
    }
  } finally {
    kit.dispose();
  }
});
