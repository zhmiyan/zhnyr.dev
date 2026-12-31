import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { workshop, discard } from '../client/scene/shapes.js';
import { fresh } from '../core/save.js';
import { room, view } from '../core/play.js';
import { caves, families } from '../content/grotto.js';
import { begin, crack } from '../core/gemfall.js';
import { village } from '../client/scene/deck.js';
import { interiorScene } from '../client/scene/inside.js';

test('real crystal centers match the touch grid; one original shard falls and returns when rewound', async () => {
  const { shaft } = await import('../client/scene/shaft.js');
  const kit = workshop(),
    box = { left: 18, top: 128, width: 306, height: 306 },
    map = begin(caves.fern.tiles),
    g = shaft(kit.part, 'fern');
  try {
    g.sync(map);
    g.frame(360, 704, box, 0, 1);
    g.camera.updateMatrixWorld();
    for (let i = 0; i < 36; i++) {
      const obj = g.scene.getObjectByName('chip:' + i),
        p = obj.getWorldPosition(new Vector3()).project(g.camera);
      assert.ok(Math.abs((1 + p.x) * 180 - 18 - ((i % 6) + 0.5) * 51) < 0.2);
      assert.ok(Math.abs((1 - p.y) * 352 - 128 - (Math.floor(i / 6) + 0.5) * 51) < 0.2);
    }
    const next = crack(map, [26]),
      id = next.ids.find((n, i) => n !== null && n !== i);
    assert.notEqual(id, undefined);
    const chip = g.scene.getObjectByName('chip:' + id),
      before = chip.position.y;
    g.sync(next);
    g.frame(360, 704, box, 0.074, 0.074);
    const mid = chip.position.y;
    assert.ok(mid < before);
    g.frame(360, 704, box, 1, 1);
    assert.ok(chip.position.y < mid);
    assert.equal(g.scene.getObjectByName('chip:26').visible, false);
    g.sync(map);
    g.frame(360, 704, box, 1, 1);
    assert.equal(chip.position.y, before);
  } finally {
    g.dispose();
    kit.dispose();
  }
});
test('each spotted companion flutters in the studio, follows the deck and visits the cottage; changing stones does not leak instances', async () => {
  const { gemStudio } = await import('../client/scene/shaft.js');
  const kit = workshop(),
    g = gemStudio(kit.part),
    c = interiorScene(kit.part),
    box = { left: 0, top: 0, width: 500, height: 380 };
  let freed = 0;
  try {
    for (const k of Object.keys(families)) {
      const glow = { moth: k, spotted: true, jewels: ['mint', k, 'ice'] };
      g.sync(glow);
      g.frame(500, 380, box, 0, 1);
      const m = g.scene.getObjectByName('moth:' + k),
        wing = m.getObjectByName('wing:1'),
        start = wing.rotation.y;
      g.frame(500, 380, box, 0.31, 0.1);
      assert.notEqual(wing.rotation.y, start);
      assert.ok(g.scene.getObjectByName('stone:1:' + k));
      g.scene.traverse((o) => {
        if (o.isInstancedMesh && !o.userData.hooked) {
          o.userData.hooked = true;
          o.addEventListener('dispose', () => freed++);
        }
      });
      const h = fresh(0),
        deck = new Group();
      h.gem = {
        records: Object.fromEntries(Object.keys(caves).map((key) => [key, 2])),
        moth: k,
        jewels: glow.jewels,
      };
      village(deck, kit.part, h, false, 0, 0)(0.8);
      assert.ok(deck.getObjectByName('moth:' + k));
      assert.ok(deck.getObjectByName('stone:1:' + k));
      discard(deck);
      c.sync(view(room([h]), 0).inside);
      c.frame(500, 380, box, 0.4, 1);
      assert.ok(c.scene.getObjectByName('moth:' + k));
    }
    assert.ok(freed > 0);
  } finally {
    c.dispose();
    g.dispose();
    kit.dispose();
  }
});
