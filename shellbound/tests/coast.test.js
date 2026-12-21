import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, DirectionalLight, Group, Scene } from 'three';
import { workshop, discard } from '../client/scene/shapes.js';
import { landscape } from '../client/scene/valley.js';
import { village } from '../client/scene/deck.js';

function setup(t) {
  const kit = workshop();
  const scene = new Scene();
  t.after(() => {
    discard(scene);
    kit.dispose();
  });
  return { scene, part: kit.part };
}

const home = { shown: [], positions: {}, dye: 'classic', beds: [null, null, null] };

function colors(node) {
  const result = new Set();
  const color = new Color();
  node.traverse((o) => {
    if (!o.isInstancedMesh) return;
    for (let i = 0; i < o.count; i++) {
      o.getColorAt(i, color);
      result.add(color.getHex());
    }
  });
  return result;
}

test('both harbor models follow their pads across decks and leave the mill turning', (t) => {
  const { scene, part } = setup(t);
  const shown = ['light', 'mill', 'postbox'];
  for (const other of [false, true]) {
    const deck = new Group();
    scene.add(deck);
    const positions = {
      mill: 'ridge',
      light: other ? 'bank' : 'porch',
      postbox: other ? 'porch' : 'bank',
    };
    const update = village(
      deck,
      part,
      { ...home, shown, positions },
      other,
      other ? 5.45 : -5.45,
      0,
    );
    const mill = deck.getObjectByName('piece:mill');
    const wheel = mill.children.find((o) => o.isGroup);
    update(1);
    assert.notEqual(wheel.rotation.z, 0);
    for (const id of ['light', 'postbox']) {
      const piece = deck.getObjectByName('piece:' + id);
      assert.equal(piece.userData.panel, 'arrange');
      assert.ok(colors(piece).size >= 4);
      const bank = positions[id] === 'bank';
      assert.deepEqual(piece.position.toArray(), bank ? [1.56, 0.04, 1.38] : [-1.68, 0.04, 1.16]);
      assert.equal(piece.scale.x, bank ? 0.78 : 1);
    }
  }
});

test('Saltbell has its own sky, rolling tide, passing sail and lantern festival', (t) => {
  const { scene, part } = setup(t);
  const sun = new DirectionalLight();
  const coast = landscape(scene, part, 'cove', sun);
  const sky = scene.background.getHex();
  const layers = coast.root.children.length;
  for (const id of ['meadow', 'lake', 'grove', 'peak', 'hollow']) {
    const old = landscape(scene, part, id, sun);
    assert.notEqual(scene.background.getHex(), sky, id);
    old.animate(100);
    discard(old.root);
  }
  const tide = coast.root.getObjectByName('surf');
  const boat = coast.root.getObjectByName('sailboat');
  const beach = coast.root.getObjectByName('beach');
  coast.animate(0);
  const start = [tide.position.z, boat.position.x, beach.position.x];
  coast.animate(1);
  assert.notEqual(tide.position.z, start[0]);
  assert.notEqual(boat.position.x, start[1]);
  assert.notEqual(beach.position.x, start[2]);
  coast.animate(86400);
  assert.ok(Math.abs(boat.position.x) < 50 && Math.abs(beach.position.x) < 50);
  coast.animate(0);
  assert.deepEqual([tide.position.z, boat.position.x, beach.position.x], start);
  assert.equal(coast.root.children.length, layers);
  discard(coast.root);
  const festival = landscape(scene, part, 'cove', sun, true);
  festival.animate(1);
  assert.ok(festival.root.children.length > layers);
  assert.equal(scene.children.length, 1);
});

test('hats move with the head on either Puddle; none and old saves stay bare', (t) => {
  const { scene, part } = setup(t);
  for (const other of [false, true]) {
    for (const hat of ['sailor', 'flower', 'crown', 'none', undefined]) {
      const update = village(scene, part, { ...home, hat, dye: 'moon' }, other, 0, 0);
      const model = scene.getObjectByName('hat:' + hat);
      if (hat && hat !== 'none') {
        assert.ok(model, 'missing ' + hat);
        assert.ok(colors(model).size >= 3);
        assert.equal(model.parent.userData.panel, 'map');
        const start = model.getWorldPosition(model.position.clone());
        update(1);
        assert.ok(model.getWorldPosition(model.position.clone()).distanceTo(start) > 0.01);
      } else {
        scene.traverse((o) => assert.ok(!o.name.startsWith('hat:')));
      }
      discard(scene.children[0]);
    }
  }
});

test('Button scuttles on the trail panel with a red carapace and a striped shell', (t) => {
  const { scene, part } = setup(t);
  const update = village(scene, part, { ...home, pet: 'cove' }, false, 0, 0);
  const button = scene.getObjectByName('Button');
  assert.equal(button?.userData.panel, 'trail');
  const palette = colors(button);
  for (const c of [0xef392e, 0xffbe63, 0xffefd0]) assert.ok(palette.has(c));
  update(0);
  const x = button.position.x;
  update(1);
  assert.notEqual(button.position.x, x);
  assert.ok(button.scale.x < 1);
  assert.ok(button.position.x < -0.63 && button.position.x > -1);
});

test('ripe corn shows golden ears between the husks on either deck', (t) => {
  const { scene, part } = setup(t);
  const beds = [{ id: 'corn', ready: 50 }, null, null];
  for (const other of [true, false]) {
    for (const now of [49, 50]) {
      village(scene, part, { ...home, beds }, other, 0, now);
      assert.equal(colors(scene).has(0xffd32e), now >= 50);
      discard(scene.children[0]);
    }
  }
});
