import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from 'three';

const frame = 1 / 60;
const run = () => ({ time: 0, wave: 1, phase: 'fight', events: [], enemies: [], allies: [],
  player: { id: 0, form: 'bud', x: 2, z: -1, r: 0.6, vx: 0, vz: 0, hp: 100, maxHp: 100 } });
const bounds = obj => new T.Box3().setFromObject(obj, true);
async function setup(t) {
  const { createActors } = await import('../client/actors.js');
  const scene = new T.Scene();
  const actors = createActors(scene);
  const state = run();
  const draw = (dt = frame) => { actors.update(state, dt); scene.updateMatrixWorld(true); };
  t.after(actors.dispose);
  return { scene, actors, state, draw };
}

test('bud is a grounded, camera-readable jewel; update never writes to the run', async t => {
  const { scene, actors, state, draw } = await setup(t);
  const before = structuredClone(state);
  draw();
  const player = scene.getObjectByName('player');
  assert.deepEqual(player.position.toArray(), [2, 0, -1]);
  const box = bounds(player);
  assert.ok(Math.abs(box.min.y) < 0.01 && box.max.y >= 1 && box.max.y < 1.58);
  for (const sign of [-1, 1]) {
    const target = player.localToWorld(new T.Vector3(sign * 0.2, 0.8, 0.53));
    const eye = new T.Raycaster(target.clone().add(new T.Vector3(0, 16, 12)), new T.Vector3(0, -0.8, -0.6));
    assert.equal(eye.intersectObject(player)[0]?.object.name, 'eyes');
  }
  assert.deepEqual(state, before);
  const resources = new Set();
  player.traverse(o => { if (o.isMesh) { resources.add(o.geometry); resources.add(o.material); } });
  let released = 0;
  for (const r of resources) r.addEventListener('dispose', () => released++);
  actors.dispose(); actors.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(released, resources.size);
});

test('a dash elongates along travel, a shot puckers, and every evolution keeps its face', async t => {
  const { scene, state, draw } = await setup(t);
  draw();
  const player = scene.getObjectByName('player');
  const size = () => bounds(player.getObjectByName('dew')).getSize(new T.Vector3());
  const bud = size();
  Object.assign(state.player, { vx: 14, dashing: .13 });
  state.events = [{ type: 'shot', source: 0 }];
  draw();
  assert.ok(size().x > 1.24 * bud.x && size().z < bud.z);
  assert.ok(player.getObjectByName('pout').visible);
  Object.assign(state.player, { vx: 0, dashing: 0 });
  state.events = [];
  for (let i = 0; i < 24; i++) draw();
  assert.equal(player.getObjectByName('pout').visible, false);
  for (const form of ['ember', 'frost', 'thorn', 'crown']) {
    state.player.form = form;
    draw();
    assert.ok(size().y > bud.y * 1.04);
    assert.ok(player.getObjectByName(form).visible);
    assert.ok(player.getObjectByName('eyes').visible);
  }
  const crown = player.getObjectByName('crown');
  assert.ok(bounds(crown).min.y > bounds(player.getObjectByName('dew')).max.y);
  const y = crown.position.y;
  draw();
  assert.notEqual(crown.position.y, y);
});

const foe = (kind, id) => ({ id, kind, x: id, z: -3, vx: 0, vz: 0, wind: 0, windMax: .7, tx: 2, tz: -1, hp: 50 });
const byId = (scene, id) => scene.getObjectByName(`actor:${id}`);

test('soldiers share painted pieces, plant their boots and turn into a readable windup', async t => {
  const { scene, state, draw } = await setup(t);
  state.enemies = ['squire', 'squire', 'mage', 'archer', 'knight', 'champion'].map((k, i) => foe(k, i + 1));
  draw();
  const meshes = obj => { const list = []; obj.traverse(m => { if (m.isMesh) list.push(m); }); return list; };
  for (const f of state.enemies) {
    const obj = byId(scene, f.id);
    assert.ok(obj, f.kind);
    assert.deepEqual(obj.position.toArray(), [f.x, 0, f.z]);
    const b = bounds(obj);
    assert.ok(Math.abs(b.min.y) < .03 && b.max.y > 1.55 && b.max.y < (f.kind === 'champion' ? 3.24 : 2.35), `${f.kind}: ${b.min.y} to ${b.max.y}`);
    assert.ok(meshes(obj).length <= 8);
  }
  const first = byId(scene, 1), twin = byId(scene, 2);
  assert.ok(meshes(first).every(m => meshes(twin).some(n => n.geometry === m.geometry && n.material === m.material)));
  const weapon = first.getObjectByName('weapon');
  const atRest = weapon.getWorldQuaternion(new T.Quaternion());
  Object.assign(state.enemies[0], { wind: .13, tx: 8, tz: -3 });
  for (let i = 0; i < 13; i++) draw();
  assert.ok(first.getWorldDirection(new T.Vector3()).x > .9);
  assert.ok(weapon.getWorldQuaternion(new T.Quaternion()).angleTo(atRest) > .7);
  state.events = [{ type: 'hit', target: 1, damage: 10 }];
  draw();
  assert.notEqual(meshes(first)[0].material, meshes(twin)[0].material);
  state.events = []; state.enemies.shift();
  draw();
  assert.equal(first.parent, null);
});

test('recruits flap, hop and bob independently at their own recorded positions', async t => {
  const { scene, draw, state } = await setup(t);
  state.allies = ['bat', 'mushroom', 'wisp'].map((kind, id) => ({ id: id + 1, x: id, z: 1, vx: 3, vz: 1, kind }));
  draw();
  const parts = ['wing-1', 'cap', 'flame'].map((name, i) => {
    const ally = byId(scene, i + 1);
    assert.ok(ally);
    assert.deepEqual(ally.position.toArray(), [i, 0, 1]);
    const m = ally.getObjectByName(name);
    return [m, m.matrixWorld.clone()];
  });
  for (let i = 0; i < 9; i++) draw();
  for (const [m, old] of parts) assert.ok(!m.matrixWorld.equals(old));
  state.allies = []; draw();
  assert.ok(!byId(scene, 1));
});

test('defeats launch a jointed limp body, hit ground, shrink out, and clear on rewind', async t => {
  const { scene, state, draw } = await setup(t);
  state.time = 12;
  state.enemies = [foe('knight', 8)];
  draw();
  const actor = byId(scene, 8), arm = actor.getObjectByName('weapon');
  const initial = arm.quaternion.clone();
  state.enemies = [];
  state.events = [{ type: 'kill', x: 8, z: -3, target: 8, power: 1.2, skill: 'slam', kind: 'knight' }];
  draw();
  state.events = [];
  const doll = scene.getObjectByName('defeat:8');
  assert.ok(doll === actor);
  const hip = doll.getObjectByName('knight-coat');
  const pos = () => hip.getWorldPosition(new T.Vector3());
  const start = pos();
  for (let i = 0; i < 13; i++) draw();
  assert.ok(pos().y > start.y + .2 && pos().x > start.x + .15);
  assert.ok(initial.angleTo(arm.quaternion) > .15, 'arm should move independently of trunk');
  for (let i = 0; i < 37; i++) draw();
  assert.ok(pos().y >= .09 && pos().y < start.y);
  assert.ok(bounds(doll).max.y < 1.5);
  for (let i = 0; i < 72; i++) draw();
  assert.equal(doll.parent, null);
  state.enemies = [foe('knight', 8)];
  draw();
  state.events = [{ type: 'kill', target: 8, x: 8, z: -3, power: 1 }];
  state.enemies.length = 0;
  draw();
  assert.ok(scene.getObjectByName('defeat:8'));
  state.time = 0; state.events = []; draw();
  assert.ok(!scene.getObjectByName('defeat:8'));
});

test('archery and casting equipment stay above the floor through attack and release', async t => {
  const { state, scene, draw } = await setup(t);
  state.enemies = [foe('archer', 2), foe('mage', 3)];
  for (const f of state.enemies) f.wind = .022;
  draw();
  state.enemies.forEach(f => { f.wind = 0; });
  for (let i = 0; i < 15; i++) {
    draw();
    for (const f of state.enemies) {
      const min = bounds(byId(scene, f.id).getObjectByName('weapon')).min.y;
      assert.ok(min > -.01, `${f.kind} during frame ${i}: ${min}`);
    }
  }
});

const knight = new URL('../.open-game/knight.glb', import.meta.url);

test('the game only builds a champion from the pinned stock model', async () => {
  const { prepareKnight } = await import('../scripts/knight.mjs');
  await assert.rejects(prepareKnight(Buffer.from('not the official GLB')), /checksum/i);
});

test('built champion is a compact embedded rig, not a clip pack', { skip: !existsSync(knight) }, () => {
  const glb = readFileSync(knight);
  assert.equal(glb.toString('ascii', 0, 4), 'glTF');
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.ok(glb.length < 1_100_000, 'avoid shipping a full 4K map for a miniature');
  const gltf = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  assert.equal(gltf.meshes[0].name, 'tobias-pennywhistle');
  assert.equal(gltf.skins[0].joints.length, 52);
  assert.ok(!gltf.animations?.length);
  assert.ok(gltf.images.every(image => !image.uri));
  assert.ok(gltf.accessors[gltf.meshes[0].primitives[0].indices].count <= 30_000 * 3);
});

// Parse the real cached mesh, skin and hierarchy with Three. Omit only the
// paint lookup in memory: Node has no ImageBitmap/JPEG decoder.
test('champion exits bind pose and keeps the licensed skin through a floppy defeat', { skip: !existsSync(knight) }, async () => {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { workshop } = await import('../client/cast/clay.js');
  const { makeGuard } = await import('../client/cast/guards.js');
  const { topple } = await import('../client/cast/flop.js');
  const glb = readFileSync(knight);
  const end = 20 + glb.readUInt32LE(12);
  const data = JSON.parse(glb.toString('utf8', 20, end));
  data.materials = [{}];
  glb.fill(32, 20, end); glb.write(JSON.stringify(data), 20);
  const { scene } = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), '');
  const kit = workshop();
  kit.knight = scene;
  const stage = new T.Scene(), state = run(), f = foe('champion', 2);
  const actor = makeGuard(stage, kit, f);
  actor.update(f, state, frame);
  stage.updateMatrixWorld();
  const skin = actor.root.getObjectByProperty('isSkinnedMesh', true);
  assert.ok(skin, 'must actually render the OpenGame model');
  assert.equal(skin.skeleton.bones.length, 52);
  assert.ok(!scene.getObjectByProperty('isSkinnedMesh', true).skeleton.bones.includes(actor.rig.head));
  assert.ok(Math.abs(bounds(skin).min.y) < .035);
  assert.ok(bounds(skin).max.y > 2.32);
  const hand = actor.root.getObjectByName('mixamorigRightHand');
  const first = hand.getWorldPosition(new T.Vector3());
  assert.ok(first.z > f.z + .11);
  Object.assign(f, { wind: .05, windMax: .9 });
  actor.update(f, state, frame);
  assert.ok(first.distanceTo(hand.getWorldPosition(new T.Vector3())) > .29);
  const doll = topple(actor, { target: 2, x: 2, z: -3, power: 1 }, state.player, kit);
  for (let i = 0; i < 58; i++) doll.update(frame);
  stage.updateMatrixWorld(true); // Box3 alone will not update sibling bones.
  assert.ok(bounds(skin).max.y < 1.75);
  let freed = false;
  skin.skeleton.computeBoneTexture();
  skin.skeleton.boneTexture.addEventListener('dispose', () => { freed = true; });
  doll.dispose();
  assert.ok(freed);
  kit.dispose();
});
