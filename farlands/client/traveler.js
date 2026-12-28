import * as T from '../vendor/three.module.js';
import { height } from '../world/terrain.js';
import { roomAt } from '../world/village.js';
import { Shapes } from './shapes.js';

// Our little courier faces local -Z. Limbs pivot at shoulder / hip, never at the origin.
export function traveler(number) {
  const model = new T.Group(),
    body = new T.Group(),
    parts = new Shapes(),
    wreath = new Shapes(),
    limbs = [];
  const ink = '#392833',
    hide = '#844632',
    bag = '#cf7339',
    skin = '#f9bd88',
    sun = '#ffb449',
    cream = '#ffe6af';
  const coat = ['#327f85', '#ae435e', '#4164a4', '#84509c'][(number - 1) % 4];
  parts
    .add('skirt', coat, 0, 0.78, 0, 0.345, 0.59, 0.268)
    .add('skirt', '#205562', 0, 0.5, 0, 0.36, 0.1, 0.28)
    .add('oval', ink, 0, 1.29, 0, 0.33, 0.349, 0.302)
    .add('oval', skin, 0, 1.29, -0.12, 0.286, 0.298, 0.24)
    .add('stone', '#e75532', 0, 1.05, 0, 0.345, 0.124, 0.32)
    .add('box', '#ed6334', 0.26, 0.91, 0.23, 0.13, 0.41, 0.065, 0, 0, 0.29)
    .add('disc', '#ae6031', 0, 1.52, 0, 0.526, 0.058, 0.473)
    .add('disc', '#e3a346', 0, 1.554, 0, 0.528, 0.038, 0.476)
    .add('skirt', '#efb450', 0, 1.671, 0, 0.357, 0.245, 0.339)
    .add('pole', hide, 0, 1.613, 0, 0.349, 0.09, 0.328)
    .add('oval', '#fff0ca', -0.315, 1.786, 0.07, 0.052, 0.212, 0.044, 0.26, 0, 0.42)
    .add('box', hide, 0, 0.778, 0.296, 0.465, 0.465, 0.227)
    .add('box', bag, 0, 0.8, 0.319, 0.42, 0.39, 0.226)
    .add('box', '#f3a746', 0, 0.852, 0.439, 0.44, 0.133, 0.048)
    .add('box', hide, 0, 0.765, 0.467, 0.084, 0.174, 0.024)
    .add('box', sun, 0, 0.756, 0.487, 0.082, 0.069, 0.014)
    .add('pole', '#8ccabc', 0, 1.044, 0.355, 0.092, 0.57, 0.092, 0, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    parts
      .add('oval', ink, side * 0.104, 1.283, -0.338, 0.022, 0.043, 0.017)
      .add('oval', '#e58668', side * 0.178, 1.233, -0.294, 0.046, 0.023, 0.021)
      .add('stone', ink, side * 0.282, 1.254, 0, 0.073, 0.21, 0.163)
      .add('pole', hide, side * 0.157, 1.044, 0.355, 0.098, 0.052, 0.098, 0, 0, Math.PI / 2);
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
    placed = false;
  function update(pos, angle, moving, earned, dt, now, reach = 0, action, site, reduce) {
    const factor = placed ? 1 - Math.exp(-dt * 18) : 1;
    const p = model.position;
    // Already predicted (local) or interpolated (remote); never ease the camera behind inputs.
    p.x = pos.x;
    p.z = pos.z;
    p.y = height(p.x, p.z);
    const asleep = action === 'sleep' && site;
    const seated = action === 'rest',
      stir = action === 'cook';
    shade.visible = !asleep;
    if (asleep) {
      p.set(site.x, height(site.x, site.z) + 1.17, site.z);
      angle = 0;
    } else if (site) angle = Math.atan2(pos.x - site.x, pos.z - site.z);
    if (roomAt(p) && !asleep) p.y += 0.14;
    body.rotation.order = 'YXZ';
    body.rotation.y +=
      Math.atan2(Math.sin(angle - body.rotation.y), Math.cos(angle - body.rotation.y)) * factor;
    placed = true;
    crown.visible = earned;
    phase += moving ? dt * 12 : 0;
    const wave = reduce ? 0 : Math.sin(now * 0.009);
    const stride = moving ? Math.sin(phase) * 0.68 : 0;
    for (const { arm, leg, side } of limbs) {
      leg.rotation.x = seated ? 1.44 : side * stride;
      arm.rotation.x = stir
        ? 1.12 + side * 0.27 * wave
        : seated
          ? 0.85
          : -side * stride * 0.72 + reach * 1.2;
      arm.rotation.y = stir ? 0.36 * wave : 0;
    }
    body.rotation.x = asleep ? -Math.PI / 2 : seated ? -0.12 : stir ? -0.17 : -reach * 0.28;
    body.position.z = asleep ? 0.89 : 0;
    body.position.y = seated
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
    dispose: () => {
      model.traverse((o) => o.geometry?.dispose());
      shade.material.dispose();
      model.removeFromParent();
    },
  };
}
