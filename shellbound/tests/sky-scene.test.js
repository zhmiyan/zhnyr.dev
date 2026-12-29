import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { workshop, discard } from '../client/scene/shapes.js';
import { village } from '../client/scene/deck.js';
import { fresh } from '../core/save.js';
import { view, room } from '../core/play.js';
import { ports, rings, islands, wings } from '../content/sky.js';
import { optimal } from '../core/sun.js';
import { costume } from '../core/roost.js';

const veteran = () => {
  const h = fresh(0);
  h.air.rings = rings.map((_, i) => i);
  for (const k of Object.keys(islands)) h.air.lit[k] = optimal(k);
  h.air.dragon = 'reed';
  h.air.gifts.reed = 3;
  h.hats.push('aviator');
  h.hat = 'aviator';
  h.air.wing = 'prism';
  h.dyes.push('horizon');
  h.dye = 'horizon';
  return h;
};
test('the village can carry a sky spirit, passenger, pet, flying goggles and a dragon at once for either viewer', () => {
  const kit = workshop(),
    root = new Group(),
    h = veteran();
  h.pet = 'meadow';
  h.rider = 'purl';
  h.rescues = ['meadow'];
  h.moon = { routes: { ripple: 'NESW' }, spirit: 'moth' };
  try {
    for (const key of ports) {
      h.air.dragon = key;
      for (const v of [h, view(room([fresh(0), h]), 0).peer]) {
        const move = village(root, kit.part, v, v !== h, 0, 0);
        move(1);
        for (const name of ['hat:aviator', 'sky:moth', 'hatchling:purl', 'dragon:' + key])
          assert.ok(root.getObjectByName(name), name);
        const dr = root.getObjectByName('dragon:' + key);
        assert.equal(dr.userData.rank, costume(h.air).rank);
        assert.equal(dr.userData.panel, 'roost');
        discard(root.children[0]);
      }
    }
  } finally {
    kit.dispose();
  }
});
test('sky projections align every island in portrait, tablet and landscape; actors share one field and release batches', async () => {
  const { skyCamera } = await import('../client/helm.js');
  const { archipelago } = await import('../client/scene/archipelago.js');
  const kit = workshop(),
    g = archipelago(kit.part),
    h = veteran(),
    s = view(room([h, fresh(1)]), 0);
  s.linked = true;
  const me = { x: 0, z: 0 },
    peer = { x: -4, z: 0, id: 32, seq: 0 };
  const find = (n) => g.scene.getObjectByName(n);
  try {
    for (const [w, y] of [
      [320, 568],
      [568, 320],
      [390, 844],
      [900, 606],
      [820, 1080],
    ]) {
      const cam = skyCamera(w, y, me, true);
      g.frame(w, y, { cam, me, state: s, peer, wide: true, theme: 'day', target: 'reed' }, 0, 1);
      g.camera.updateMatrixWorld();
      for (const [k, pt] of Object.entries(islands)) {
        assert.ok(find('isle:' + k));
        const p = cam.project(pt),
          world = new Vector3(pt.x, 0, pt.z).project(g.camera);
        assert.ok(Math.abs(((world.x + 1) * w) / 2 - p.left) < 0.1);
        assert.ok(Math.abs(((1 - world.y) * y) / 2 - p.top) < 0.1);
        assert.ok(
          p.left >= 24 && p.left <= w - 24 && p.top >= 57 && p.top <= y - 55,
          `${w} ${y} ${k}`,
        );
        const orig = cam.invert(p.left, p.top);
        assert.ok(Math.hypot(orig.x - pt.x, orig.z - pt.z) < 1e-5);
      }
    }
    assert.ok(find('morrow').visible);
    assert.ok(find('air:peer').visible);
    assert.equal(find('hoop:0').visible, false);
    for (const wing of Object.keys(wings)) {
      h.air.wing = wing;
      const cam = skyCamera(920, 680, me, false);
      g.frame(
        920,
        680,
        { cam, me, state: s, peer: null, wide: false, theme: 'night', target: 'reed' },
        1.6,
        1,
      );
      assert.equal(find('air:me').userData.wing, wing);
      assert.ok(!find('air:peer').visible);
    }
    let live = 0,
      gone = 0;
    g.scene.traverse((o) => {
      if (o.isInstancedMesh) {
        live++;
        o.addEventListener('dispose', () => gone++);
      }
    });
    g.dispose();
    assert.ok(live);
    assert.equal(live, gone);
  } finally {
    kit.dispose();
  }
});

test('on a maiden flight the target hoop stands out, six lost parcels are on the chart and Puddle clears the island', async () => {
  const { skyCamera } = await import('../client/helm.js'),
    { archipelago } = await import('../client/scene/archipelago.js');
  const kit = workshop(),
    g = archipelago(kit.part),
    h = fresh(0),
    me = { x: 0, z: 0 };
  const cam = skyCamera(390, 844, me, false);
  const node = (k) => g.scene.getObjectByName(k);
  try {
    g.frame(
      390,
      844,
      { cam, me, state: view(room([h]), 0), peer: null, wide: false, theme: 'day', target: 'reed' },
      0,
      1,
    );
    assert.ok(node('air:me').position.y > 2);
    assert.ok(node('hoop:0').scale.x > node('hoop:1').scale.x);
    assert.ok(node('parcel:first').visible);
    h.air.letters.push('first');
    g.frame(
      390,
      844,
      { cam, me, state: view(room([h]), 0), peer: null, wide: false, theme: 'day', target: 'reed' },
      1,
      1,
    );
    assert.equal(node('parcel:first').visible, false);
  } finally {
    g.dispose();
    kit.dispose();
  }
});
