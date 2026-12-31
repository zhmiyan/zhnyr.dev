import * as T from '../vendor/three.module.js';
import { exchangeStall } from './stall.js';
import { Shapes } from './shapes.js';
import { height, random } from '../world/terrain.js';
import { roomAt } from '../world/village.js';

const oak = '#76432e',
  bark = '#482b2a',
  wood = '#ba7740',
  gold = '#f1b54e',
  linen = '#ffe3ac',
  stone = '#837675',
  iron = '#443942',
  bloom = '#fa7f69';
const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
function box(b, t, x, y, z, w, h, d, rz = 0) {
  b.add('box', t, x, y, z, w, h, d, 0, 0, rz);
}
function place(scene, mesh, p) {
  mesh.position.set(p.x, height(p.x, p.z), p.z);
  scene.add(mesh);
  return mesh;
}
function lantern(b, lit, x, y, z) {
  box(b, iron, x, y, z, 0.24, 0.43, 0.24);
  box(lit, '#ffcf71', x, y, z, 0.263, 0.29, 0.266);
  b.add('cone', oak, x, y + 0.33, z, 0.27, 0.24, 0.27);
}
function windowBox(b, lit, x, z, trim) {
  box(b, bark, x, 1.72, z, 1.28, 1.6, 0.22);
  box(lit, '#ffe497', x, 1.72, z, 1.08, 1.38, 0.244);
  box(b, oak, x, 1.72, z, 0.09, 1.5, 0.264);
  box(b, oak, x, 1.75, z, 1.1, 0.09, 0.263);
  for (const s of [-1, 1]) box(b, trim, x + s * 0.78, 1.74, z, 0.25, 1.5, 0.24);
  box(b, wood, x, 0.88, z + 0.14, 1.55, 0.25, 0.48);
  for (let i = 0; i < 7; i++) {
    b.add('bud', '#4c863d', x - 0.62 + 0.2 * i, 1.05, z + 0.2, 0.19, 0.16, 0.2);
    b.add('bud', i % 2 ? bloom : gold, x - 0.62 + 0.2 * i, 1.2, z + 0.22, 0.1, 0.12, 0.11);
  }
}
function shelf(b, x, z) {
  for (const y of [0.8, 1.55, 2.3]) {
    box(b, oak, x, y, z, 2.15, 0.11, 0.38);
    for (let j = 0; j < 6; j++) {
      const px = x - 0.86 + 0.34 * j,
        col = [gold, '#398778', '#ba5331', linen][(j + Math.round(y * 3)) % 4];
      b.add('skirt', col, px, y + 0.235, z, 0.15, 0.35, 0.15).add(
        'disc',
        bark,
        px,
        y + 0.44,
        z,
        0.106,
        0.068,
        0.106,
      );
    }
  }
}
function building(parent, b) {
  const group = place(parent, new T.Group(), b),
    floor = new Shapes(),
    roof = new Shapes();
  const w = b.w / 2,
    d = b.d / 2,
    gap = b.door / 2;
  const layers = [];
  function layer(material, lit, side) {
    const part = material.mesh(),
      lights = lit.mesh(glow);
    group.add(part, lights);
    layers.push({ part, lights, side });
  }
  for (let i = 0; i < b.d * 2; i++)
    box(floor, i % 2 ? '#bb794c' : '#b16c44', 0, 0.032, -d + 0.25 + 0.5 * i, b.w, 0.105, 0.49);
  box(floor, b.trim, 0, 0.09, 0.1, 2.5, 0.025, b.d - 1);
  box(floor, gold, 0, 0.11, 0.1, 2.3, 0.014, b.d - 1.2);
  box(floor, b.trim, 0, 0.124, 0.1, 2.18, 0.015, b.d - 1.35);
  for (let i = -1; i < 2; i++) box(floor, linen, 0, 0.14, 0.1 + 1.5 * i, 0.38, 0.02, 0.38);
  box(floor, wood, 0, 0.04, d + 0.26, b.door + 0.27, 0.14, 0.58);
  group.add(floor.mesh());
  for (const side of [-1, 1]) {
    const end = new Shapes(),
      edge = new Shapes(),
      lights = new Shapes(),
      edgeLights = new Shapes(),
      z = side * d;
    if (side === 1) {
      for (const k of [-1, 1]) {
        box(end, linen, (k * (w + gap)) / 2, 1.56, z, w - gap, 3.22, 0.16);
        box(end, oak, k * gap, 1.59, z, 0.22, 3.3, 0.32);
        windowBox(end, lights, (k * (w + gap)) / 2, z, b.trim);
      }
      box(end, oak, 0, 2.98, z, b.door + 0.22, 0.47, 0.3);
      box(end, b.trim, 0, 2.98, z + 0.195, b.door - 0.02, 0.38, 0.11);
      for (const k of [-1, 0, 1])
        box(end, gold, k * 0.46, 2.98, z + 0.272, 0.16, 0.16, 0.08, 0.785);
      lantern(end, lights, gap + 0.1, 2.3, z + 0.33);
    } else {
      box(end, linen, 0, 1.58, z, b.w, 3.22, 0.18);
      shelf(end, b.id === 'inn' ? 0 : -1.65, z + 0.3);
    }
    for (const k of [-1, 1]) box(end, bark, k * w, 1.65, z, 0.24, 3.38, 0.29);
    box(end, oak, 0, 3.11, z, b.w + 0.4, 0.19, 0.28);
    if (side < 0) box(end, oak, 0, 0.24, z, b.w + 0.4, 0.19, 0.28);
    box(edge, linen, w * side, 1.58, 0, 0.16, 3.22, b.d);
    for (const y of [0.24, 3.12]) box(edge, oak, w * side, y, 0, 0.25, 0.19, b.d);
    for (let i = -1; i <= 1; i++) {
      const dz = (i * b.d) / 3;
      box(edge, oak, w * side, 1.6, dz, 0.21, 3.26, 0.19);
      if (i === 0) lantern(edge, edgeLights, (w - 0.24) * side, 2.26, dz);
    }
    layer(end, lights, side > 0 ? 'front' : 'back');
    layer(edge, edgeLights, side > 0 ? 'right' : 'left');
  }
  const span = w + 0.55,
    rise = 2.25,
    angle = Math.atan2(rise, span),
    length = Math.hypot(rise, span);
  for (const k of [-1, 1]) {
    const z = d * k;
    roof.point(-w, 3.15, z, linen);
    roof.point(w, 3.15, z, linen);
    roof.point(0, 5.35, z, linen);
    box(roof, oak, 0, 4.05, z, 0.18, 2.25, 0.22);
    box(roof, oak, k * w * 0.45, 3.82, d, w * 0.82, 0.16, 0.21, k * 0.39);
    box(roof, b.roof, k * span * 0.5, 4.21, 0, length, 0.24, b.d + 1.3, -angle * k);
    box(roof, bark, k * span * 0.5, 4.17, d + 0.66, length + 0.1, 0.22, 0.15, -angle * k);
    for (let i = 1; i <= 6; i++)
      box(roof, b.roof, (k * span * i) / 6, 5.46 - (rise * i) / 6, 0, 0.105, 0.13, b.d + 1.36);
  }
  box(roof, bark, 0, 5.44, 0, 0.27, 0.25, b.d + 1.5);
  box(roof, stone, w * 0.64, 5, -d * 0.6, 0.66, 2.24, 0.68);
  box(roof, bark, w * 0.64, 6.1, -d * 0.6, 0.82, 0.24, 0.89);
  const crown = roof.mesh();
  group.add(crown);
  return (p, cam, first) => {
    const inside = roomAt(p) === b;
    // In third person, lift the roof and the camera-side wall only while visiting this room.
    const x = cam.x - b.x,
      z = cam.z - b.z;
    const cut =
      !first &&
      (inside ||
        roomAt(cam) === b ||
        (Math.abs(p.x - b.x) < gap && Math.abs(p.z - b.z - d) < 0.45));
    crown.visible = !cut;
    for (const { part, lights, side } of layers) {
      const hide =
        cut &&
        { front: z > d - 0.32, back: z < -d + 0.32, left: x < -w + 0.32, right: x > w - 0.32 }[
          side
        ];
      part.visible = lights.visible = !hide;
    }
  };
}
function bed(b, index) {
  const quilt = index % 2 ? '#b84842' : '#427883';
  box(b, bark, 0, 0.34, 0, 1.6, 0.4, 2.55);
  box(b, linen, 0, 0.59, 0, 1.57, 0.24, 2.5);
  box(b, quilt, 0, 0.74, 0.33, 1.61, 0.12, 1.8);
  for (const k of [-1, 1]) {
    box(b, oak, 0.72 * k, 0.64, -1.21, 0.18, 1.24, 0.18);
    box(b, gold, 0.72 * k, 0.83, 0.33, 0.08, 0.055, 1.82);
  }
  box(b, oak, 0, 0.8, -1.2, 1.6, 0.62, 0.18);
  box(b, gold, 0, 0.822, 0.96, 1.5, 0.04, 0.075);
  b.add('oval', '#fff6de', 0, 0.76, -0.84, 0.67, 0.14, 0.32);
}
function well(b, lit) {
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    b.add(
      'box',
      i % 2 ? stone : '#afa59a',
      Math.sin(a) * 0.8,
      0.39,
      Math.cos(a) * 0.8,
      0.4,
      0.88,
      0.28,
      0,
      a,
    );
  }
  b.add('disc', '#3790af', 0, 0.64, 0, 0.7, 0.08, 0.7).add(
    'cone',
    '#528e83',
    0,
    2.39,
    0,
    1.43,
    0.88,
    1.43,
  );
  for (const i of [-1, 1]) box(b, oak, 0.83 * i, 1.14, 0, 0.16, 2.25, 0.16);
  box(b, wood, 0, 1.86, 0, 1.98, 0.16, 0.16);
  box(b, linen, 0, 1.46, 0, 0.048, 0.95, 0.048);
  b.add('skirt', oak, 0, 0.98, 0, 0.22, 0.36, 0.22).add(
    'disc',
    iron,
    0,
    0.92,
    0,
    0.228,
    0.05,
    0.23,
  );
  lantern(b, lit, 0.72, 1.6, 0.22);
}
function stove(b, lit) {
  box(b, stone, 0, 0.7, 0, 1.66, 1.25, 1.1);
  box(b, iron, 0, 1.3, 0, 1.78, 0.15, 1.21);
  box(b, iron, 0, 0.72, 0.58, 1.21, 0.79, 0.09);
  box(lit, '#ff8e38', 0, 0.7, 0.64, 1.02, 0.52, 0.052);
  for (let i = -2; i < 3; i++) box(b, iron, i * 0.19, 0.73, 0.69, 0.05, 0.68, 0.08);
  b.add('pole', iron, 0.62, 2.22, -0.3, 0.17, 2.1, 0.17)
    .add('skirt', '#d87337', -0.22, 1.56, 0, 0.42, 0.43, 0.42)
    .add('disc', gold, -0.22, 1.8, 0, 0.38, 0.066, 0.38)
    .add('stone', iron, -0.22, 1.9, 0, 0.11);
}
function keeper(b) {
  const hair = '#692d23',
    skin = '#e2a175';
  b.add('skirt', '#305f57', 0, 0.63, 0, 0.42, 1.08, 0.36)
    .add('oval', hair, 0, 1.46, 0, 0.395, 0.44, 0.36)
    .add('oval', skin, 0, 1.42, 0.135, 0.321, 0.33, 0.296)
    .add('oval', hair, 0, 1.7, 0.2, 0.352, 0.17, 0.27)
    .add('stone', hair, 0.21, 1.89, -0.12, 0.22)
    .add('oval', '#ffbd5b', 0, 1.1, 0, 0.34, 0.095, 0.32);
  box(b, linen, 0, 0.61, 0.305, 0.52, 0.72, 0.086);
  for (const k of [-1, 1]) {
    b.add('oval', bark, k * 0.12, 1.44, 0.408, 0.03, 0.057, 0.022).add(
      'oval',
      '#ad5343',
      k * 0.2,
      1.37,
      0.367,
      0.058,
      0.025,
      0.032,
    );
    b.add('skirt', '#397963', k * 0.38, 0.9, 0.04, 0.13, 0.44, 0.13, 0, 0, k * 0.2).add(
      'oval',
      skin,
      k * 0.43,
      0.68,
      0.14,
      0.1,
      0.11,
      0.1,
    );
  }
  b.add('bud', gold, 0.28, 1.73, 0.35, 0.1);
  box(b, wood, 0, 0.29, 0.02, 0.15, 0.36, 0.15);
}
function fire(b, lit) {
  for (let i = 0; i < 11; i++) {
    const a = (i * 2 * Math.PI) / 11;
    b.add(
      'stone',
      i % 2 ? stone : '#645347',
      0.68 * Math.sin(a),
      0.12,
      0.68 * Math.cos(a),
      0.22,
      0.21,
      0.23,
      a,
    );
  }
  for (const k of [-1, 1]) b.add('pole', oak, 0, 0.23, 0, 0.135, 1.21, 0.13, 0, 0.65 * k, 1.57);
  lit.add('disc', '#ed6332', 0, 0.25, 0, 0.52, 0.08, 0.52);
}
export function hamlet(scene, book) {
  const village = new T.Group();
  scene.add(village);
  const houses = book.buildings.map((b) => building(village, b)),
    flames = [],
    lights = [],
    pots = [];
  let host, clerk;
  for (const [i, site] of book.stations.entries()) {
    if (site.kind === 'pier' || site.kind === 'garden' || site.actions.includes('quarry')) continue;
    const b = new Shapes(),
      lit = new Shapes();
    if (site.kind === 'market') clerk = exchangeStall(b, lit, lantern);
    if (site.kind === 'bed') bed(b, i);
    if (site.kind === 'keeper') keeper(b);
    if (site.kind === 'well') well(b, lit);
    if (site.kind === 'stove') stove(b, lit);
    if (site.kind === 'fire') {
      fire(b, lit);
      const flame = new Shapes();
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4;
        flame.add(
          'cone',
          j % 2 ? '#ffd45e' : '#ff7632',
          Math.sin(a) * 0.23,
          0.3 + j * 0.038,
          Math.cos(a) * 0.23,
          0.205,
          0.58 + j * 0.076,
          0.21,
          0,
          a,
          0.2,
        );
      }
      const f = place(village, flame.mesh(glow), site);
      f.position.y += 0.19;
      flames.push(f);
    }
    if (site.actions.includes('cook')) {
      const pot = place(village, new T.Group(), site),
        base = site.kind === 'fire' ? 1.03 : 1.87;
      if (site.kind === 'fire') {
        const ironwork = new Shapes();
        for (const side of [-1, 1])
          box(ironwork, iron, 0.48 * side, 0.51, 0, 0.064, 0.91, 0.065, side * 0.29);
        ironwork
          .add('skirt', iron, 0, 0.89, 0, 0.45, 0.36, 0.45)
          .add('disc', gold, 0, base, 0, 0.38, 0.08, 0.38)
          .add('disc', '#cb532b', 0, base + 0.05, 0, 0.34, 0.035, 0.34);
        pot.add(ironwork.mesh());
      }
      const steam = new Shapes();
      for (let j = 0; j < 4; j++)
        steam.add(
          'bud',
          '#ffeecc',
          0.13 * Math.sin(j * 3.8),
          0.21 * j,
          0.14 * Math.cos(j),
          0.062 + 0.02 * j,
        );
      const wisps = steam.mesh(
        new T.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        }),
      );
      pot.add(wisps);
      pots.push({ id: site.id, pot, wisps, base });
    }
    const mesh = place(village, b.mesh(), site);
    if (site.kind === 'market') mesh.add(clerk);
    if (site.kind === 'keeper') host = mesh;
    if (lit.pos.length) place(village, lit.mesh(glow), site);
    if (['fire', 'stove', 'keeper', 'market'].includes(site.kind)) {
      const light = place(village, new T.PointLight(0xffaa50, 0, 8, 1.5), site);
      light.position.y += site.kind === 'fire' ? 1.12 : 2.2;
      lights.push({ light, fire: site.kind === 'fire' });
    }
  }
  const posts = new Shapes(),
    lamps = new Shapes();
  for (const [x, z] of [
    [-2, -22],
    [2, -22],
    [-4.7, -16],
    [6, -10],
    [12, -10],
    [-11, -16],
  ]) {
    const y = height(x, z);
    box(posts, oak, x, y + 1, z, 0.13, 2.25, 0.13);
    lantern(posts, lamps, x, y + 2.23, z);
  }
  // A garland above the mill courtyard.
  for (let i = 0; i <= 26; i++) {
    const a = i / 26,
      x = -2 + 4 * a,
      z = -22,
      y = height(x, z) + 2.27 - 0.26 * Math.sin(Math.PI * a);
    box(posts, bark, x, y, z, 0.24, 0.029, 0.07);
    if (i % 3 === 1)
      lamps.add('bud', i % 2 ? '#fff097' : '#ffab69', x, y - 0.07, z, 0.069, 0.09, 0.069);
  }
  village.add(posts.mesh(), lamps.mesh(glow));
  return (p, cam, first, day, now, reduce, visitors) => {
    const t = reduce ? 0 : now / 1000;
    for (const { id, pot, wisps, base } of pots) {
      pot.visible = visitors.some((v) => v.activity?.id === id && v.activity.action === 'cook');
      wisps.position.y = base + 0.22 + Math.sin(t * 3) * 0.12;
      wisps.rotation.y = t * 1.7;
    }
    for (const [i, m] of flames.entries()) {
      m.scale.y = 0.97 + 0.16 * Math.sin(t * 7 + i) + 0.09 * Math.sin(t * 13);
      m.rotation.y = t * 0.9;
    }
    for (const { light, fire } of lights)
      light.intensity = fire ? 6 + 1.3 * Math.sin(t * 7) : 2 + 8 * (1 - day.light);
    if (clerk) {
      const { x, z } = clerk.parent.position;
      clerk.rotation.y = Math.max(
        -0.83,
        Math.min(0.83, Math.atan2(p.x - x, Math.max(0.5, p.z - z))),
      );
      clerk.rotation.z = 0.045 * Math.sin(t * 1.47);
    }
    if (host)
      host.rotation.y = Math.max(
        -0.65,
        Math.min(0.65, Math.atan2(p.x - host.position.x, p.z - host.position.z)),
      );
    for (const update of houses) update(p, cam, first);
  };
}
