import * as T from '../vendor/three.module.js';
import { height } from '../world/terrain.js';
import { roomAt } from '../world/village.js';
import { Shapes } from './shapes.js';

// Our little courier faces local -Z. Limbs pivot at shoulder / hip, never at the origin.
import { tailor, fabric } from './tailor.js';
import { motion } from './moves.js';
export function traveler(book, look) {
  const model = new T.Group(),
    body = new T.Group(),
    parts = new Shapes(),
    wreath = new Shapes(),
    limbs = [];
  const colors = fabric(book, look),
    { skin, coat, boots: hide, trim: bag } = colors,
    cream = '#ffe6af';
  tailor(parts, look, colors);
  for (const side of [-1, 1]) {
    const leg = new Shapes()
      .add('pole', '#3d424b', 0, -0.194, 0, 0.105, 0.37, 0.108)
      .add('box', hide, 0, -0.422, -0.049, 0.208, 0.177, 0.313)
      .add('pole', bag, 0, -0.312, 0, 0.117, 0.064, 0.125)
      .mesh();
    const arm = new Shapes()
      .add('skirt', coat, 0, -0.152, 0, 0.115, 0.323, 0.109)
      .add('disc', cream, 0, -0.299, 0, 0.119, 0.078, 0.114)
      .add('oval', skin, 0, -0.38, 0, 0.094, 0.105, 0.097)
      .mesh();
    leg.position.set(side * 0.14, 0.515, 0);
    arm.position.set(side * 0.31, 0.965, 0);
    arm.rotation.z = side * 0.21;
    limbs.push({ leg, arm, side });
    body.add(leg, arm);
  }
  for (let n = 0; n < 20; n++) {
    const a = (n * Math.PI) / 10;
    wreath.add(
      'bud',
      n % 2 ? '#fff2d5' : n % 4 === 2 ? '#e8495b' : '#82b633',
      0.352 * Math.cos(a),
      1.651,
      0.346 * Math.sin(a),
      0.077,
    );
  }
  const crown = wreath.mesh();
  body.add(parts.mesh(), crown);
  const shade = new T.Mesh(
    new T.CircleGeometry(0.44, 14),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.28,
      color: 0x263227,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.038;
  model.add(body, shade);
  let phase = 0,
    placed = false,
    heading = 0;
  function update(
    pos,
    angle,
    moving,
    earned,
    dt,
    now,
    reach = 0,
    action,
    site,
    reduce,
    gesture,
    serverTime,
  ) {
    const factor = placed ? 1 - Math.exp(-dt * 18) : 1;
    const p = model.position;
    // Already predicted (local) or interpolated (remote); never ease the camera behind inputs.
    p.x = pos.x;
    p.z = pos.z;
    p.y = height(p.x, p.z);
    const asleep = action === 'sleep' && site;
    const homeBed = asleep && site.lot;
    model.rotation.y = homeBed ? (site.face * Math.PI) / 2 : 0;
    const casting = action === 'fish' && site;
    const seated = action === 'rest',
      stir = action === 'cook';
    shade.visible = !asleep;
    if (asleep) {
      p.set(site.x, height(site.x, site.z) + (homeBed ? 1.02 : 1.17), site.z);
      angle = 0;
    } else if (casting) angle = Math.atan2(-site.dx, -site.dz);
    else if (site) angle = Math.atan2(pos.x - site.x, pos.z - site.z);
    if (roomAt(p) && !asleep) p.y += 0.14;
    body.rotation.order = 'YXZ';
    const move = !moving && !action && motion(book, gesture, serverTime, reduce);
    if (move && gesture.angle !== undefined) angle = gesture.angle;
    if (homeBed) heading = 0;
    heading += Math.atan2(Math.sin(angle - heading), Math.cos(angle - heading)) * factor;
    body.rotation.y = heading + (move?.turn || 0);
    body.rotation.z = move?.tilt || 0;
    placed = true;
    crown.visible = earned;
    phase += moving ? dt * 12 : 0;
    const wave = reduce ? 0 : Math.sin(now * 0.009);
    const stride = moving ? Math.sin(phase) * 0.68 : 0;
    for (const { arm, leg, side } of limbs) {
      arm.rotation.z = side * 0.21;
      if (move) {
        const [x, y, z] = side < 0 ? move.left : move.right;
        leg.rotation.x = side * move.step;
        arm.rotation.set(x, y, z + side * 0.21);
        continue;
      }
      leg.rotation.x = seated ? 1.44 : side * stride;
      arm.rotation.x = casting
        ? 1.39 + side * 0.18 + wave * 0.04
        : stir
          ? 1.12 + side * 0.27 * wave
          : seated
            ? 0.85
            : -side * stride * 0.72 + reach * 1.2;
      arm.rotation.y = stir ? 0.36 * wave : 0;
    }
    body.rotation.x = asleep ? -Math.PI / 2 : seated ? -0.12 : stir ? -0.17 : -reach * 0.28;
    if (move) body.rotation.x = move.dip;
    body.position.z = asleep ? 0.89 : 0;
    body.position.y = move
      ? move.rise
      : seated
        ? -0.33
        : moving
          ? 0.072 * Math.abs(Math.sin(phase))
          : reduce
            ? 0
            : 0.012 * Math.sin(now * 0.003);
  }
  return {
    model,
    update,
    key: JSON.stringify(look),
    portrait(angle, earned) {
      body.rotation.y = angle;
      crown.visible = earned;
    },
    dispose: () => {
      model.traverse((o) => o.geometry?.dispose());
      shade.material.dispose();
      model.removeFromParent();
    },
  };
}
