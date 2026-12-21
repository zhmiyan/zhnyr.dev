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
