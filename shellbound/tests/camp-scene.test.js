import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { fresh } from '../core/save.js';
import { view, room } from '../core/play.js';
import { places } from '../content/world.js';
import { workshop, discard } from '../client/scene/shapes.js';
import { village } from '../client/scene/deck.js';

test('a second heart displays the companion keepsake on either deck without revealing private stories', () => {
  const kit = workshop(),
    base = new Group();
  try {
    for (const id of Object.keys(places)) {
      const h = fresh(0);
      h.friends = [id];
      h.pet = id;
      village(base, kit.part, h, false, 0, 0);
      assert.ok(!base.getObjectByName('keepsake'));
      discard(base.children[0]);
      h.day = 2;
      h.camp.bonds[id] = { hearts: 2, day: 2 };
      for (const [model, other] of [
        [h, false],
        [view(room([fresh(0), h]), 0).peer, true],
      ]) {
        village(base, kit.part, model, other, 0, 1)(1);
        assert.ok(
          base.getObjectByName('keepsake')?.getObjectByProperty('isInstancedMesh', true),
          id,
        );
        discard(base.children[0]);
      }
    }
  } finally {
    kit.dispose();
  }
});

test('a linked camp seats both travelers and friends, updates dough and tears down its batches', async () => {
  const { campfire } = await import('../client/scene/campfire.js');
  const kit = workshop();
  const pair = room([fresh(1), fresh(1)]);
  pair.linked = true;
  pair.homes[0].pet = 'cove';
  pair.homes[1].pet = 'peak';
  pair.homes[0].camp.bonds.cove = { hearts: 2, day: 2 };
  const set = campfire(kit.part);
  let v = view(pair, 0);
  set.sync(v);
  assert.ok(set.scene.getObjectByName('keepsake'));
  assert.ok(set.scene.getObjectByName('visitor'));
  v.oven = { dough: ['oat', 'milk'], end: null };
  set.sync(v);
  assert.equal(set.scene.getObjectByName('tray').children.filter((x) => x.visible).length, 2);
  set.frame(390, 844, { left: 10, top: 140, width: 370, height: 260 }, 0);
  const light = set.scene.getObjectByName('firelight');
  const a = light.intensity;
  set.frame(390, 844, { left: 10, top: 140, width: 370, height: 260 }, 1);
  assert.notEqual(light.intensity, a);
  set.sync({ ...v, linked: false, peer: null });
  assert.ok(!set.scene.getObjectByName('visitor'));
  let total = 0,
    released = 0;
  set.scene.traverse((n) => {
    if (n.isInstancedMesh) {
      total++;
      n.addEventListener('dispose', () => released++);
    }
  });
  set.dispose();
  assert.ok(total > 0);
  assert.equal(released, total);
  kit.dispose();
});
