import * as T from '../vendor/three.module.js';
import { pond, piers } from '../content/stillwater.js';
import { random, height } from '../world/terrain.js';
import { Shapes, dispose } from './shapes.js';

const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const bark = '#643522',
  oak = '#a6512a',
  cedar = '#d59050',
  linen = '#fff1cf',
  leaf = '#599e49',
  iron = '#453338',
  gold = '#ffc55b';
const box = (b, c, x, y, z, w, h, d, rz = 0) => b.add('box', c, x, y, z, w, h, d, 0, 0, rz);
const signs = [-1, 1];
function pier(s) {
  const planks = new Shapes(),
    lamps = new Shapes(),
    group = new T.Group();
  for (let i = 0; i < 16; i++) {
    const z = -1.38 + i * 0.32;
    box(planks, [cedar, '#ce8141', '#e3a25f'][i % 3], 0, -0.062, z, 3.16, 0.12, 0.308);
    for (const k of signs) planks.add('disc', iron, k * 1.175, 0.004, z, 0.029, 0.017, 0.029);
  }
  for (const k of signs) {
    box(planks, bark, k * 1.197, -0.172, 1, 0.19, 0.169, 5.02);
    for (const z of [-1.27, 1, 3.2]) {
      const x = k * 1.488;
      planks
        .add('pole', bark, x, -0.22, z, 0.112, 1.38, 0.112)
        .add('disc', cedar, x, 0.485, z, 0.126, 0.064, 0.126);
      for (const y of [0.212, 0.285]) planks.add('pole', '#ffe3a0', x, y, z, 0.135, 0.066, 0.135);
    }
    const x = k * 1.488;
    box(planks, bark, x, 1.03, -1.27, 0.091, 1.31, 0.096);
    box(planks, bark, x - k * 0.165, 1.56, -1.27, 0.47, 0.08, 0.083);
    const hx = x - k * 0.354;
    box(planks, iron, hx, 1.473, -1.27, 0.032, 0.194, 0.031);
    lamps.add('pole', '#ffce66', hx, 1.211, -1.27, 0.132, 0.334, 0.132);
    for (const y of [1.02, 1.389]) planks.add('disc', iron, hx, y, -1.27, 0.156, 0.061, 0.156);
    planks.add(
      'cone',
      s.id === 'reed' ? '#29615c' : '#9f4834',
      hx,
      1.472,
      -1.27,
      0.196,
      0.148,
      0.196,
    );
    for (let i = 0; i < 10; i++) {
      const t = i / 10;
      box(
        planks,
        '#f3ce8d',
        x,
        0.366 - 0.211 * Math.sin(t * Math.PI),
        1.11 + t * 2.17,
        0.046,
        0.052,
        0.254,
      );
    }
  }
  // Little spare tackle box and a landing net on the bank.
  box(planks, '#1d6660', 1.82, 0.06, 2.64, 0.705, 0.5, 0.6);
  box(planks, cedar, 1.82, 0.331, 2.64, 0.753, 0.106, 0.63);
  for (const x of [1.64, 2]) box(planks, bark, x, 0.134, 2.64, 0.061, 0.53, 0.642);
  box(planks, gold, 1.82, 0.18, 2.967, 0.109, 0.13, 0.042);
  planks.add('pole', oak, -1.9, 0.49, 2.9, 0.031, 1.93, 0.031, 0, 0, 0.2);
  for (let i = 0; i < 14; i++) {
    const a = (i * 2 * Math.PI) / 14;
    box(
      planks,
      linen,
      -2.151 + 0.34 * Math.cos(a),
      1.648 + 0.37 * Math.sin(a),
      2.9,
      0.187,
      0.044,
      0.045,
      a + Math.PI / 2,
    );
  }
  group.add(planks.mesh(), lamps.mesh(lit));
  group.position.set(s.x, height(s.x, s.z), s.z);
  group.rotation.y = Math.atan2(-s.dx, -s.dz);
  return group;
}
function basin() {
  const shape = new Shapes(),
    glints = new Shapes(),
    rng = random(-8, 1, 987);
  const { x, z, r, water: y } = pond;
  const rings = [0, 2.5, 5.1, 7, 8.2, r + 0.16],
    colors = ['#145e73', '#187b88', '#1a918e', '#40b2a2', '#78c6a6', '#bee1ad'];
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < 60; i++) {
      const emit = (n, k) => {
        const a = (k * Math.PI) / 30,
          b = rings[n];
        shape.point(x + b * Math.cos(a), y, z + b * Math.sin(a), colors[n]);
      };
      emit(j - 1, i);
      emit(j - 1, i + 1);
      emit(j, i);
      emit(j, i);
      emit(j - 1, i + 1);
      emit(j, i + 1);
    }
  for (let i = 0; i < 120; i++) {
    const a = rng() * Math.PI * 2,
      d = Math.sqrt(rng()) * 8.46,
      px = x + d * Math.cos(a),
      pz = z + d * Math.sin(a);
    shape.add(
      'box',
      i % 4 ? '#69c7b7' : '#c1ebcf',
      px,
      y + 0.013,
      pz,
      0.12 + rng() * 0.46,
      0.007,
      0.035,
      0,
      a * 0.07,
    );
  }
  for (let n = 0; n < 72; n++) {
    const a = (n * Math.PI) / 36,
      dx = Math.cos(a),
      dz = Math.sin(a);
    if ((dx > 0.9 && Math.abs(dz) < 0.26) || (dz > 0.9 && Math.abs(dx) < 0.26)) continue;
    const px = x + dx * (r + 0.12),
      pz = z + dz * (r + 0.12);
    shape.add(
      'stone',
      n % 3 ? '#8b8b76' : '#bca682',
      px,
      y + 0.05,
      pz,
      0.31 + rng() * 0.35,
      0.17 + rng() * 0.27,
      0.437,
      0,
      a,
      0,
    );
    if (n % 3 === 1)
      for (let j = 0; j < 6; j++) {
        const h = 0.55 + rng() * 0.61,
          u = px - dx * 0.47 + rng() * 0.46,
          v = pz - dz * 0.42 + rng() * 0.45;
        shape.add('pole', leaf, u, y + h * 0.5, v, 0.026, h, 0.026);
        if (j % 2) shape.add('oval', '#995025', u, y + h, v, 0.057, 0.178, 0.057);
        shape.add(
          'cone',
          j % 2 ? '#79a938' : '#629846',
          u,
          y + h * 0.196,
          v,
          0.061,
          h * 0.76,
          0.083,
          0,
          0,
          j % 2 ? 0.35 : -0.32,
        );
      }
    if (n % 4 === 1) {
      const d = 6.25 + rng() * 1.6,
        u = x + dx * d,
        v = z + dz * d;
      for (let i = 0; i < 4; i++)
        shape.add(
          'disc',
          i % 2 ? '#80b641' : '#519949',
          u + rng() * 0.89,
          y + 0.041 + i * 0.009,
          v + rng() * 0.76,
          0.217 + rng() * 0.24,
          0.031,
          0.275,
        );
      for (let j = 0; j < 6; j++) {
        const angle = (j * Math.PI) / 3;
        shape.add(
          'oval',
          j % 2 ? '#fff0ec' : '#ff96b7',
          u + 0.45 + 0.104 * Math.cos(angle),
          y + 0.154,
          v + 0.368 + 0.104 * Math.sin(angle),
          0.095,
          0.086,
          0.119,
          0,
          angle,
          0,
        );
      }
      shape.add('bud', gold, u + 0.45, y + 0.22, v + 0.368, 0.092);
    }
  }
  // A handful of dim, submerged silhouettes close to the floats.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.43,
      d = 1 + rng() * 4.22,
      px = x + d * Math.cos(a),
      pz = z + d * Math.sin(a);
    shape
      .add('oval', '#176671', px, y + 0.008, pz, 0.096, 0.009, 0.273, 0, a)
      .add(
        'bud',
        '#176671',
        px + 0.293 * Math.sin(a),
        y + 0.008,
        pz + 0.293 * Math.cos(a),
        0.116,
        0.01,
        0.093,
        0,
        a,
      );
  }
  for (let i = 0; i < 28; i++) {
    const a = rng() * Math.PI * 2,
      d = 1.3 + rng() * 5.3;
    box(glints, '#ddffeb', d * Math.sin(a), 0, d * Math.cos(a), 0.06 + rng() * 0.24, 0.007, 0.02);
  }
  return { shore: shape.mesh(), glints: glints.mesh(lit) };
}
function tackle() {
  const group = new T.Group(),
    stick = new Shapes(),
    bob = new Shapes();
  stick
    .add('pole', bark, 0, 0.12, 0, 0.043, 0.48, 0.043)
    .add('pole', cedar, 0, 1.405, 0, 0.023, 2.31, 0.023);
  for (let i = 0; i < 5; i++) stick.add('pole', iron, 0, 0.465 + i * 0.51, 0, 0.033, 0.062, 0.033);
  stick.add('disc', gold, 0.049, 0.265, 0, 0.105, 0.086, 0.105, 0, 0, Math.PI / 2);
  bob
    .add('oval', '#ed4937', 0, 0.115, 0, 0.105, 0.158, 0.105)
    .add('pole', linen, 0, 0.109, 0, 0.111, 0.071, 0.111)
    .add('pole', iron, 0, 0.282, 0, 0.018, 0.167, 0.018)
    .add('bud', gold, 0, 0.39, 0, 0.044);
  const rod = stick.mesh(),
    float = bob.mesh(lit),
    line = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(), new T.Vector3()]),
      thread,
    );
  const ring = new T.Mesh(new T.RingGeometry(0.92, 1, 32), ripple);
  ring.rotation.x = -Math.PI / 2;
  line.frustumCulled = false;
  group.add(rod, line, float, ring);
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    tip = new T.Vector3();
  function pose(p, site, ready, t, reduce) {
    const { dx, dz } = site;
    const start = rod.position;
    start.set(p.x - dz * 0.38 + dx * 0.31, height(p.x, p.z) + 0.96, p.z + dx * 0.38 + dz * 0.31);
    dir.set(dx, ready ? 0.68 : 0.485, dz).normalize();
    rod.quaternion.setFromUnitVectors(up, dir);
    tip.copy(start).addScaledVector(dir, 2.56);
    const pulse = reduce ? 0.5 : Math.sin(t * 5) * 0.5 + 0.5;
    const u = site.x + dx * 4.77 + (p.x - site.x) * Math.abs(dz),
      v = site.z + dz * 4.77 + (p.z - site.z) * Math.abs(dx);
    float.position.set(u, pond.water + (ready ? -0.168 + pulse * 0.06 : pulse * 0.038), v);
    ring.position.set(u, pond.water + 0.043, v);
    ring.scale.setScalar(ready ? 0.45 + pulse * 0.39 : 0.2 + pulse * 0.093);
    const a = line.geometry.attributes.position;
    a.setXYZ(0, tip.x, tip.y, tip.z);
    a.setXYZ(1, (tip.x + u) / 2, (tip.y + float.position.y) / 2 - 0.12, (tip.z + v) / 2);
    a.setXYZ(2, u, float.position.y + 0.24, v);
    a.needsUpdate = true;
  }
  return { group, pose };
}
const thread = new T.LineBasicMaterial({ color: '#fff4c9' }),
  ripple = new T.MeshBasicMaterial({ color: '#fff9c3', side: T.DoubleSide });
export function stillwater(scene) {
  const group = new T.Group(),
    gear = new Map(),
    { shore, glints } = basin();
  scene.add(group);
  group.add(shore, glints, ...piers.map(pier));
  return (state, now, reduce) => {
    const t = reduce ? 0 : now / 1000;
    group.visible = Math.hypot(state.me.pos.x - pond.x, state.me.pos.z - pond.z) < 59;
    glints.position.set(
      pond.x + 0.12 * Math.sin(t),
      pond.water + 0.029,
      pond.z + 0.16 * Math.cos(t * 0.8),
    );
    const present = new Set();
    for (const p of [{ ...state, pos: state.me.pos }, ...state.others]) {
      if (p.activity?.action !== 'fish') continue;
      const s = piers.find((d) => d.id === p.activity.id);
      if (!s) continue;
      if (!gear.has(p.number)) {
        const rig = tackle();
        group.add(rig.group);
        gear.set(p.number, rig);
      }
      present.add(p.number);
      gear.get(p.number).pose(p.pos, s, p.activity.ready, t, reduce);
    }
    for (const [id, rig] of gear)
      if (!present.has(id)) {
        dispose(rig.group);
        gear.delete(id);
      }
    return gear.size;
  };
}
