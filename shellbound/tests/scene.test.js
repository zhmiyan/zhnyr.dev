import test from 'node:test';
import assert from 'node:assert/strict';
import { Group } from 'three';
import { workshop, discard } from '../client/scene/shapes.js';
import { village } from '../client/scene/deck.js';
import { plans } from '../content/world.js';
import { fresh } from '../core/save.js';
test('a moved piece has the same anchor from either side of a bridge and every blueprint renders', () => {
  const kit = workshop(),
    root = new Group();
  try {
    for (const id of Object.keys(plans)) {
      const h = {
        ...fresh(0),
        shown: [id],
        positions: { [id]: 'bank' },
        dye: 'moon',
        pet: 'hollow',
      };
      for (const other of [true, false]) {
        const update = village(root, kit.part, h, other, 0, 0);
        update(5);
        const piece = root.getObjectByName('piece:' + id);
        assert.ok(piece?.getObjectByProperty('isInstancedMesh', true), 'missing model ' + id);
        assert.ok(piece.position.z > 1 && piece.position.x > 0);
        discard(root.children[0]);
      }
    }
  } finally {
    kit.dispose();
  }
});

import { walks } from '../content/walks.js';
import { play, room } from '../core/play.js';
test('each pressed flower appears on both decks, with wings for the complete set', () => {
  const kit = workshop(),
    root = new Group();
  try {
    for (const other of [false, true]) {
      const h = fresh(0);
      const ids = Object.keys(walks);
      if (other) h.flowers = ids;
      else h.press = Object.fromEntries(ids.map((id) => [id, walks[id].par]));
      village(root, kit.part, h, other, 0, 1)(3);
      for (const id of ids)
        assert.ok(root.getObjectByName('bloom:' + id), 'missing deck flower ' + id);
      assert.ok(root.getObjectByName('butterflies'));
      discard(root.children[0]);
    }
  } finally {
    kit.dispose();
  }
});

test('clearing geometry follows the five-by-five touch grid at each biome, moving without a second context', async () => {
  const kit = workshop();
  try {
    for (const place of Object.keys(walks)) {
      const h = fresh(0);
      h.place = place;
      const s = play(room([h]), 0, { type: 'walk', place }, 1, () => 0);
      const { clearing } = await import('../client/scene/clearing.js');
      const set = clearing(kit.part, s.walk);
      const box = { left: 25, top: 50, width: 350, height: 350 };
      set.frame(400, 700, box, 1, 1);
      set.camera.updateMatrixWorld();
      for (let i = 0; i < 25; i++) {
        const v = set.anchor(i).project(set.camera);
        assert.ok(Math.abs((v.x + 1) * 200 - (25 + 70 * ((i % 5) + 0.5))) < 0.1);
        assert.ok(Math.abs((1 - v.y) * 350 - (50 + 70 * (Math.floor(i / 5) + 0.5))) < 0.1);
      }
      assert.equal(set.scene.getObjectByName('walker').visible, true);
      assert.equal(set.scene.getObjectByName('guide').visible, true);
      set.dispose();
    }
  } finally {
    kit.dispose();
  }
});

test('placing a ghost of a packed piece leaves the saved and visitor layouts alone', async () => {
  const { dressed } = await import('../client/terrace.js');
  const home = fresh(0);
  home.built = ['bench', 'lamp'];
  home.shown = ['lamp'];
  home.positions = { bench: 'porch', lamp: 'ridge' };
  const original = structuredClone(home);
  assert.equal(typeof dressed, 'function');
  const next = dressed(home, { lens: 'arrange', model: 'bench', target: 'bank' });
  assert.deepEqual(next.shown, ['lamp', 'bench']);
  assert.equal(next.positions.bench, 'bank');
  assert.equal(dressed(home, { lens: 'arrange', model: 'bench', target: 'ridge' }), home);
  assert.deepEqual(home, original);
  assert.equal(dressed(home, {}), home);
});
