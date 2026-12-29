import { Vector3, Quaternion, Euler } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { group, sides, gold, honey, coral, wine, plum } from './clay.js';

// An in-game same-origin file. No third-party requests or animation library.
// Late arrivals replace a procedural stand-in, or free themselves after exit.
export function loadChampion(kit) {
  if (typeof document === 'undefined') return () => {};
  let closed = false;
  function release(scene) {
    const mesh = scene.getObjectByProperty('isSkinnedMesh', true);
    mesh.skeleton.dispose();
    mesh.geometry.dispose();
    mesh.material.map?.dispose();
    mesh.material.map?.image?.close?.();
    mesh.material.dispose();
  }
  new GLTFLoader().load(new URL('./knight.glb', document.baseURI).href, ({ scene }) => {
    if (closed) return release(scene);
    const armor = scene.getObjectByProperty('isSkinnedMesh', true).material;
    armor.metalness = .09;
    armor.roughness = .53;
    kit.knight = scene;
  }, undefined, err => {
    if (!closed) console.warn('Knight unavailable; using the reserve captain.', err);
  });
  return () => {
    closed = true;
    if (kit.knight) release(kit.knight);
    kit.knight = null;
  };
}

function plume(p) {
  p.drum(gold, 0, .619, -.075, .093, .184, .127);
  p.ball([wine, coral], 0, .739, -.286, .152, .162, .397, .108);
  p.ball([wine, coral], 0, .571, -.566, .129, .141, .286, -.922);
  for (const d of sides) {
    p.gem(honey, d * .118, .713, -.215, .044, .064, .164);
    p.ball([coral, 0xff902c], .078 * d, .779, -.375, .068, .103, .321, .181, -.176 * d);
  }
}

function cloak(p) {
  for (const d of sides) {
    p.box([wine, coral], .179 * d, -.251, -.337, .454, .891, .066, .517, 0, .27 * d);
    p.box(gold, .304 * d, -.605, -.543, .402, .049, .079, .517, 0, .27 * d);
    p.ball(coral, .22 * d, .143, -.027, .169, .101, .162);
    p.bead(gold, .195 * d, .142, .106, .074, .071, .052);
  }
  p.gem(honey, 0, -.256, -.401, .143, .178, .067, .517);
}

// Parent-space bind frames let the authored rotations below be in the same
// +Z-facing coordinates as all the other toys despite local bone roll.
export function royalGuard(root, kit, { blade, shield, stride }) {
  const model = clone(kit.knight);
  model.updateMatrixWorld(true);
  const skin = model.getObjectByProperty('isSkinnedMesh', true);
  const armor = skin.material;
  const bone = name => model.getObjectByName('mixamorig' + name);
  const pair = name => ['Right', 'Left'].map(side => bone(side + name));
  const hip = bone('Hips'), head = bone('Head');
  const arms = pair('Arm'), legs = pair('UpLeg'), hands = pair('Hand'), feet = pair('Foot');
  const rotation = new Quaternion(), angles = new Euler(0, 0, 0, 'XYZ');
  function driver(obj) {
    const parent = obj.parent.getWorldQuaternion(new Quaternion());
    const inverse = parent.clone().invert();
    const bind = obj.quaternion.clone();
    return (x, y = 0, z = 0) => {
      rotation.setFromEuler(angles.set(x, y, z));
      obj.quaternion.copy(inverse).multiply(rotation).multiply(parent).multiply(bind);
    };
  }
  const chest = driver(bone('Spine1')), nod = driver(head);
  const shoulders = arms.map(driver), elbows = pair('ForeArm').map(driver);
  const thighs = legs.map(driver), knees = pair('Leg').map(driver), ankles = feet.map(driver);
  const base = hip.position.clone();
  const vertical = new Vector3(0, 1, 0).applyQuaternion(hip.parent.getWorldQuaternion(new Quaternion()).invert())
    .divide(hip.parent.getWorldScale(new Vector3()));

  function attach(obj, name, build) {
    const mount = group(obj, name);
    mount.scale.setScalar(1 / obj.getWorldScale(new Vector3()).x);
    obj.getWorldQuaternion(mount.quaternion).invert();
    return kit.piece(mount, name + '-paint', build);
  }
  attach(head, 'royal plume', plume);
  attach(bone('Spine2'), 'royal cape', cloak);
  const sword = attach(hands[0], 'weapon', p => {
    p.ball(plum, -.051, -.02, 0, .126, .112, .117);
    blade(p, -.05, 0, 0, true);
  });
  const guard = attach(hands[1], 'guard', p => {
    p.ball(plum, .046, 0, 0, .115, .114, .115);
    shield(p, .044, .053, .128);
  });
  root.add(model);
  root.scale.setScalar(1.396);
  // No frustum-bound recomputation of 15k weighted vertices on spawn.
  skin.frustumCulled = false;
  const gear = [];
  model.traverse(o => { if (o.isMesh && o !== skin) gear.push(o); });

  function pose({ beat, breathe, gait, draw, thrust, hit, walk }) {
    const swing = Math.cos(beat) * gait;
    hip.position.copy(base).addScaledVector(vertical, -.027 * Math.abs(swing) - .029 * draw);
    chest(.067 * gait - .133 * draw + .226 * thrust - .231 * hit, -.157 * swing - .382 * draw + .51 * thrust, .057 * swing);
    nod(-.157 - .052 * gait + .135 * draw + .033 * breathe, .19 * draw - .25 * thrust, .041 * breathe);
    for (let i = 0; i < 2; i++) {
      const d = sides[i];
      const { travel, lift } = stride(beat + i * Math.PI);
      const fold = lift * gait * 4.92 + .36 * draw;
      const angle = -travel * gait * walk * 1.91 - .52 * fold;
      thighs[i](angle, 0, .091 * d);
      knees[i](fold);
      ankles[i](-angle - fold - lift * gait, 0, -.09 * d);
    }
    shoulders[0](-.36 + .27 * swing - .99 * draw + .58 * thrust, .181 + .257 * thrust, .14);
    elbows[0](-.409 - .53 * draw, .286);
    shoulders[1](-.45 - .187 * swing - .402 * draw, -.162, -.233);
    elbows[1](-.34 - .397 * thrust, -.24);
    sword.rotation.set(.985 + .55 * draw + .68 * thrust, -.095, .156);
    guard.rotation.set(.673 + .188 * draw, .244, .102);
    skin.material = hit > .61 ? kit.materials.flash : armor;
    for (const mesh of gear) mesh.material = hit > .61 ? kit.materials.flash : kit.materials.enamel;
  }
  return { pose, hip, head, arms, legs, armor, tips: { hands, feet }, dispose: () => skin.skeleton.dispose() };
}
