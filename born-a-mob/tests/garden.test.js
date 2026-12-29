import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGarden } from '../client/garden.js';

const scene = new THREE.Scene();
const garden = createGarden(scene);
test.beforeEach(() => garden.update(1, 0, 0));
test.after(() => garden.dispose());

function meshes(scene) {
  scene.updateMatrixWorld(true);
  const list = [];
  scene.traverseVisible(o => { if (o.isMesh) list.push(o); });
  return list;
}

function groundAt(objects, x, z) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
  return ray.intersectObjects(objects, false).find(hit => Math.abs(hit.point.y) < 1e-5);
}

test('the walkable plane is level and extends beyond the panned camera on both axes', () => {
  const world = meshes(scene).filter(o => o.name === 'Clearing');
  for (const [x, z] of [[0, 0], [9.9, 0], [-2, 8], [0, -10], [-24, 24], [24, -24], [-28, -6], [1, 28]]) {
    const hit = groundAt(world, x, z);
    assert.ok(hit, `no ground at ${x}, ${z}`);
    assert.ok(hit.face.normal.y > 0.99);
  }
});

function fieldColor(world, x, z) {
  const { object, face, barycoord } = groundAt(world, x, z);
  const { color } = object.geometry.attributes;
  if (!color) return object.material.color.clone();
  const rgb = THREE.Triangle.getInterpolatedAttribute(color, face.a, face.b, face.c, barycoord, new THREE.Vector3());
  return new THREE.Color(rgb.x, rgb.y, rgb.z);
}

test('dappled turf darkens toward the boundary and changes chapter in both directions', () => {
  const chapter = new Map();
  for (const wave of [1, 2, 3, 4, 5, 6, 1]) {
    garden.update(wave, wave, 1 / 60);
    const world = meshes(scene).filter(o => o.name === 'Clearing');
    const center = fieldColor(world, 0, 0);
    const edge = fieldColor(world, 0, 9.82);
    assert.ok(center.r + center.g + center.b > 1.3 * (edge.r + edge.g + edge.b));
    const channel = wave < 3 ? 'g' : wave < 5 ? 'r' : 'b';
    assert.equal(Math.max(center.r, center.g, center.b), center[channel]);
    if (chapter.has(channel)) assert.ok(chapter.get(channel).equals(center));
    chapter.set(channel, center);
    assert.ok(!fieldColor(world, 4, -3).equals(fieldColor(world, -4, 3)));
  }
});

test('a continuous inlaid ring marks radius 10, with raised setts outside, not inside', () => {
  const world = meshes(scene).filter(o => o.name === 'Clearing');
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 0.5);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12 + 0.021;
    const sample = r => {
      ray.ray.origin.set(Math.cos(a) * r, 0.5, Math.sin(a) * r);
      return ray.intersectObjects(world, false)[0]?.point.y ?? 0;
    };
    assert.ok(sample(10) > 0.01, `gap at ${a}`);
    assert.ok(sample(10.34) > 0.04, `missing border at ${a}`);
    assert.ok(sample(9.6) < 0.04, `raised paving in arena at ${a}`);
  }
});

test('stepping stones continue into a textured, obstacle-free playing field', () => {
  const point = new THREE.Vector3();
  const sections = new Set();
  const paths = new Set();
  for (const object of meshes(scene)) {
    const { position } = object.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
      const { x, y, z } = point;
      if (y <= 0 || Math.hypot(x, z) >= 9.8) continue;
      assert.ok(y <= 0.035, `obstacle at ${x}, ${y}, ${z}`);
      if (Math.hypot(x, z) < 6) sections.add(Math.floor(Math.atan2(x, z) * 4 / Math.PI));
      if (Math.abs(x) < 1 && Math.abs(z) > 7 && y > 0.012) paths.add(Math.sign(z));
    }
  }
  assert.equal(sections.size, 8, 'painted details in every octant');
  assert.equal(paths.size, 2, 'north and south approach paving');
});

test('a luminous gate between stone piers crowns the northern ruins', () => {
  const world = meshes(scene);
  const north = x => {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 1.7, -9), new THREE.Vector3(0, 0, -1), 0, 5);
    return ray.intersectObjects(world, false)[0]?.object.material;
  };
  assert.ok(north(0)?.isMeshBasicMaterial, 'self-lit portal');
  assert.ok(north(-2.2)?.isMeshLambertMaterial, 'western pier');
  assert.ok(north(2.2)?.isMeshLambertMaterial, 'eastern pier');
  for (const side of [-1, 1]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(side, 0, 0), 10, 13);
    assert.ok(ray.intersectObjects(world, false).length, 'side ruins');
  }
});

test('the canopy wraps around panned views without projecting over players on the south rim', () => {
  const point = new THREE.Vector3();
  for (const wave of [1, 3, 5]) {
    garden.update(wave, 1.25, 0);
    const near = new Set(), far = new Set();
    for (const object of meshes(scene)) {
      const { position } = object.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
        const { x, y, z } = point;
        if (y < 0.1) continue;
        if (z > 0 && Math.hypot(x, z - y * 12 / 16) < 10) {
          assert.fail(`${object.name} blocks a player in wave ${wave} at ${x}, ${y}, ${z}`);
        }
        const sector = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 8) % 16;
        const r = Math.hypot(x, z);
        if (r >= 13 && r <= 18 && y > 1.6) near.add(sector);
        if (r >= 20 && r <= 28 && y > 2.5) far.add(sector);
      }
    }
    assert.equal(near.size, 16, 'near forest');
    assert.equal(far.size, 16, 'distant forest');
  }
});

test('chapter landmarks change silhouette as well as palette, and return on replay', () => {
  const names = ['Mossgate', 'Ember Vault', 'Moonkeep'];
  const geometry = new Map();
  for (const wave of [1, 2, 3, 4, 5, 6, 1]) {
    garden.update(wave, 0, 0);
    const landmarks = meshes(scene).filter(o => names.includes(o.name));
    assert.equal(landmarks.length, 1);
    const [landmark] = landmarks;
    const expected = names[Math.floor((wave - 1) / 2)];
    assert.equal(landmark.name, expected);
    const bounds = new THREE.Box3().setFromObject(landmark);
    assert.ok(bounds.max.y > 2 && bounds.min.x < -10 && bounds.max.x > 10);
    if (geometry.has(expected)) assert.equal(geometry.get(expected), landmark.geometry);
    geometry.set(expected, landmark.geometry);
  }
  assert.equal(new Set([...geometry.values()].map(g => g.attributes.position.count)).size, 3);
});

test('the portal turns and fabric ripples from absolute time without drifting on pause or replay', () => {
  const pool = scene.getObjectByName('Portal');
  const start = pool.quaternion.clone();
  garden.update(1, 0.8, 1 / 60);
  assert.ok(pool.quaternion.angleTo(start) > 0.05);
  const cloth = scene.getObjectByName('Pennants');
  assert.ok(cloth?.isMesh);
  const buffer = cloth.geometry.attributes.position;
  const pose = buffer.array.slice();
  garden.update(2, 0.8, 1 / 30);
  assert.deepEqual(buffer.array, pose);
  garden.update(5, 2.8, 1 / 60);
  assert.notDeepEqual(buffer.array, pose);
  garden.update(1, 0.8, 0);
  assert.deepEqual(buffer.array, pose);
  assert.equal(cloth.geometry.attributes.position, buffer);
});

test('the verge carries low flowers, leaf fans and stone outcrops outside the ward', () => {
  const verge = scene.getObjectByName('Understory');
  assert.ok(verge?.visible);
  const { position, color } = verge.geometry.attributes;
  const petals = new Set(), mass = new Set();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i);
    assert.ok(Math.hypot(x, z) > 10.4);
    const sector = Math.floor(Math.atan2(z, x) / Math.PI * 6);
    if (color.getX(i) > 0.65 && y > 0.1) petals.add(sector);
    if (y > 0.55 && Math.hypot(x, z) < 14.8) mass.add(sector);
  }
  assert.ok(petals.size >= 10);
  assert.ok(mass.size >= 10);
});

test('baked soft contact shade grounds the perimeter without darkening the fight center', () => {
  const shade = scene.getObjectByName('Dapple');
  assert.ok(shade?.material.transparent && !shade.material.depthWrite);
  const { position, color } = shade.geometry.attributes;
  assert.equal(color.itemSize, 4);
  let clear = 0, dark = 0;
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.hypot(position.getX(i), position.getZ(i)) > 6.5);
    if (color.getW(i) === 0) clear++;
    if (color.getW(i) > 0.25) dark++;
  }
  assert.ok(clear > dark && dark > 10);
});

test('each chapter has its own low inlay near the edge but no markers in the action center', () => {
  const hues = new Set();
  for (let wave of [1, 3, 5]) {
    garden.update(wave, 1.6, 1 / 60);
    const detail = meshes(scene).find(o => ['Mossgate', 'Ember Vault', 'Moonkeep'].includes(o.name));
    const { position, color } = detail.geometry.attributes;
    let count = 0;
    for (let i = 0; i < position.count; i++) {
      const radius = Math.hypot(position.getX(i), position.getZ(i));
      if (radius > 9.85) continue;
      assert.ok(radius > 6.6 && position.getY(i) < 0.024 && position.getY(i) > 0);
      if (count++ === 0) hues.add(new THREE.Color().fromBufferAttribute(color, i).getHex());
    }
    assert.ok(count > 50, `chapter ${wave} should carry into the playfield`);
  }
  assert.equal(hues.size, 3);
});

test('disposal frees hidden chapters and shared materials once without touching the host scene', () => {
  const host = new THREE.Scene();
  const actor = new THREE.Group();
  host.add(actor);
  const stage = createGarden(host);
  stage.update(3, 11, 1 / 60);
  const resources = new Set();
  host.traverse(o => {
    if (o.isMesh) resources.add(o.geometry).add(o.material);
    assert.ok(!o.isLight && !o.isCamera);
  });
  let released = 0;
  for (const res of resources) res.addEventListener('dispose', () => released++);
  stage.dispose();
  stage.dispose();
  assert.equal(released, resources.size);
  assert.deepEqual(host.children, [actor]);
});

test('the garden fits a seven-draw, 70k-triangle budget on every wave without textures', () => {
  const checked = new Set();
  for (let wave = 1; wave <= 6; wave++) {
    garden.update(wave, wave / 60, 1 / 60);
    let calls = 0, triangles = 0;
    for (const { geometry, material } of meshes(scene)) {
      assert.ok(!Array.isArray(material) && !material.map && !material.isShaderMaterial);
      calls += 1;
      triangles += geometry.index.count / 3;
      if (checked.has(geometry)) continue;
      checked.add(geometry);
      const { position, color } = geometry.attributes;
      assert.equal(position.count, color.count);
      assert.ok(geometry.index.array.every(i => i < position.count));
      for (const attr of Object.values(geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
    }
    assert.ok(calls <= 7 && triangles <= 70000, `wave ${wave}: ${calls} calls, ${triangles} triangles`);
  }
});
