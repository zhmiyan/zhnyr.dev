import { Vector3, Quaternion } from 'three';
import { sat } from './clay.js';

const step = 1 / 90;

// Seven point marionette. Integrate in the actor's yaw frame; the pelvis and
// neck form a rigid spine. Head, gloves and feet swing on sockets fixed to
// that spine. The same solver drives both the carved toys and the GLB bones.
export function topple(actor, event, source, kit) {
  const { root, rig } = actor;
  const { hip, head, arms, legs, tips } = rig;
  root.name = `defeat:${event.target}`;
  root.position.set(event.x, 0, event.z);
  const size = root.scale.x;
  root.updateWorldMatrix(true, true);
  for (const boot of legs) if (boot.parent === root) hip.attach(boot);
  root.traverse(m => {
    if (m.material === kit.materials.flash) m.material = m.isSkinnedMesh ? rig.armor : kit.materials.enamel;
  });
  const from = obj => root.worldToLocal(obj.getWorldPosition(new Vector3()));
  const localFrame = obj => root.quaternion.clone().invert().multiply(obj.getWorldQuaternion(new Quaternion()));
  const power = (event.power || 1) * (event.skill === 'slam' ? 1.22 : 1);
  const away = new Vector3(event.x - source.x, 0, event.z - source.z);
  if (away.lengthSq() < .001) away.set(0, 0, 1);
  away.normalize().applyQuaternion(root.quaternion.clone().invert());
  const side = event.target % 2 ? 1 : -1;
  const points = [];
  function point(x, radius, kick, up, fan) {
    const velocity = away.clone().multiplyScalar(kick * power).add(new Vector3(fan, up * Math.sqrt(power), 0));
    const p = { x, prev: x.clone().addScaledVector(velocity, -step / size), radius };
    points.push(p);
    return p;
  }
  const base = point(from(hip), .224, 1.44, 4.36, -.56 * side);
  const neck = point(from(head), .307, 3.96, 3.75, 1.02 * side);
  const original = neck.x.clone().sub(base.x);
  const length = original.length();
  original.normalize();
  const parent = localFrame(hip.parent), parentInv = parent.clone().invert();
  const rest = hip.quaternion.clone();
  const joints = [];
  function joint(object, tip, radius, kick, up, fan) {
    const start = from(object);
    const end = tip.isVector3 ? root.worldToLocal(object.localToWorld(tip)) : from(tip);
    const axis = end.clone().sub(start);
    const frame = localFrame(object.parent);
    joints.push({ object, end: point(end, radius, kick, up, fan), length: axis.length(),
      offset: start.sub(base.x), axis: axis.normalize(), pivot: new Vector3(),
      frame, inverse: frame.clone().invert(), q: object.quaternion.clone() });
  }
  joint(head, new Vector3(0, tips ? .565 : .304, 0), .408, 4.37, 3.91, -.433 * side);
  for (let i = 0; i < 2; i++) {
    const d = i === 0 ? -1 : 1;
    const bow = actor.kind === 'archer' && i === 0;
    const hand = tips?.hands[i] ?? new Vector3(.102 * d, bow ? -.092 : -.287, bow ? .293 : .17);
    joint(arms[i], hand, .162, -1.16, 6.12 + d, d * 3.7);
    joint(legs[i], tips?.feet[i] ?? new Vector3(0, -.319, .039), .146, -.96, 2.84 + d, d * 1.98);
  }
  const delta = new Vector3(), spin = new Quaternion(), inverse = new Quaternion(), turn = new Quaternion();
  function integrate() {
    for (const { x, prev } of points) {
      delta.subVectors(x, prev).multiplyScalar(.993);
      prev.copy(x);
      x.add(delta);
      x.y -= 17.5 * step * step / size;
    }
    for (let pass = 0; pass < 5; pass++) {
      delta.subVectors(neck.x, base.x);
      const dif = (delta.length() - length) * .5;
      delta.normalize();
      base.x.addScaledVector(delta, dif);
      neck.x.addScaledVector(delta, -dif);
      spin.setFromUnitVectors(original, delta);
      for (const j of joints) {
        j.pivot.copy(j.offset).applyQuaternion(spin).add(base.x);
        delta.subVectors(j.end.x, j.pivot).normalize();
        j.end.x.copy(j.pivot).addScaledVector(delta, j.length);
      }
      for (const p of points) p.x.y = Math.max(p.radius, p.x.y);
    }
    for (const { x, prev, radius } of points) {
      if (x.y > radius) continue;
      // Keep a little of the impact speed for a bounce; damp sliding fast.
      prev.y = x.y + Math.min(0, x.y - prev.y) * .236;
      prev.x += (x.x - prev.x) * .259;
      prev.z += (x.z - prev.z) * .259;
    }
  }
  function pose() {
    hip.position.copy(hip.parent.worldToLocal(root.localToWorld(delta.copy(base.x))));
    hip.quaternion.copy(parentInv).multiply(spin).multiply(parent).multiply(rest);
    inverse.copy(spin).invert();
    for (const j of joints) {
      delta.subVectors(j.end.x, j.pivot).normalize().applyQuaternion(inverse);
      turn.setFromUnitVectors(j.axis, delta);
      j.object.quaternion.copy(j.inverse).multiply(turn).multiply(j.frame).multiply(j.q);
    }
  }
  let age = 0, debt = 0;
  function update(dt) {
    age += dt;
    if (age >= 1.36) return false;
    debt += dt;
    if (debt < step) return true;
    while (debt >= step) { integrate(); debt -= step; }
    pose();
    const shrink = sat((age - .87) / .49);
    root.scale.setScalar(size * (1 - shrink * shrink));
    return true;
  }
  return { root, update, dispose: actor.dispose };
}
