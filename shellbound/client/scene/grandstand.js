import { fields } from '../../content/scouts.js';
import { tracks, circuits } from '../../content/derby.js';
import { random } from './shapes.js';
import { blossom } from './flora.js';
const cream = 0xfff4c8,
  wood = 0x954620,
  dark = 0x382731,
  gold = 0xffc441,
  leaf = 0x559348;
function landmark(g, course, x, z, r) {
  const { box, orb, cone, log, rod, rock } = g,
    tint = fields[course].tree;
  if (course === 'peak') {
    for (let j = -1; j <= 1; j++) {
      const h = j ? 1.45 : 2.86;
      cone(j ? 0x7767c3 : 0x84d7ef, x + j * 0.62, h / 2, z, 0.66 * r, h, 0.64 * r, -0.12 * j);
      cone(0xf5e9ff, x + j * 0.67, h * 0.847, z, 0.22 * r, h * 0.331, 0.22 * r, -0.12 * j);
    }
  } else if (course === 'hollow') {
    for (let j = 0; j < 2; j++) {
      const h = j ? 0.982 : 1.96,
        u = x + 0.73 * j,
        v = z + 0.41 * j;
      log(cream, u, h * 0.48, v, 0.158, h);
      orb(0xffcb56, u, h, v, 0.74 * r, 0.18, 0.74 * r);
      orb(j ? 0xdf528e : 0x8467e7, u, h + 0.213, v, 0.79 * r, 0.469, 0.79 * r);
      for (let k = 0; k < 7; k++)
        orb(
          0xffed9d,
          u + 0.499 * r * Math.sin(k * 0.898),
          h + 0.575,
          v + 0.499 * r * Math.cos(k * 0.898),
          0.096,
        );
    }
  } else if (course === 'lake') {
    log(leaf, x, 0.026, z, 0.94 * r, 0.112, 0.791 * r);
    blossom(g, x, 0.201, z, 0.41, 0xffa5c7);
    for (let k = -1; k <= 1; k++) {
      const h = k ? 1.186 : 1.79;
      rod(0xa0c43e, [x, 0, z], [x + 0.318 * k, h, z], 0.055);
      log(0x8c4b2a, x + 0.318 * k, h, z, 0.115, 0.58);
    }
  } else if (course === 'cove') {
    rod(wood, [x, 0, z], [x - 0.196, 2.08, z], 0.155);
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785;
      orb(
        k % 2 ? tint : 0x7cc842,
        x - 0.196 + 0.625 * Math.sin(a),
        2.113,
        z + 0.625 * Math.cos(a),
        0.262,
        0.152,
        0.774,
        0,
        0.246,
        a,
      );
    }
    orb(wood, x, 1.88, z + 0.119, 0.23);
  } else {
    const apple = course === 'grove';
    log(wood, x, 0.824, z, 0.198, 1.748);
    for (let j = -1; j <= 1; j++) {
      const h = j ? 1.548 : 2.223;
      rock(
        j ? tint : apple ? 0xffb13a : 0x77b93f,
        x + j * 0.54,
        h,
        z,
        0.711 * r,
        0.873 * r,
        0.7 * r,
      );
      if (apple) orb(0xc83225, x + j * 0.496, h - 0.18, z + 0.619 * r, 0.2);
      else blossom(g, x + j * 0.449, h + 0.34, z + 0.549 * r, 0.164, cream);
    }
    box(cream, x, 0.853, z + 0.198, 0.486, 0.181, 0.142);
  }
}
function bunting({ rod, orb, cone }, x, z, tint) {
  rod(wood, [x, 0, z], [x, 2.53, z], 0.068);
  orb(gold, x, 2.57, z, 0.117);
  let prev;
  for (let j = 0; j <= 9; j++) {
    const u = j / 9,
      p = [x + u * 5.15, 2.313 - 0.495 * Math.sin(u * Math.PI), z];
    if (prev) rod(dark, prev, p, 0.023);
    prev = p;
    if (j > 0 && j < 9)
      cone(
        [cream, tint, gold, 0xe65440][j % 4],
        p[0],
        p[1] - 0.206,
        z,
        0.223,
        0.416,
        0.054,
        Math.PI,
      );
  }
}
function stand({ orb, box, log }, x, z, tint) {
  box(wood, x, 0.382, z, 2.86, 0.719, 0.87);
  box(0xfac07a, x, 0.77, z, 2.93, 0.145, 0.94);
  for (const k of [-1, 0, 1]) {
    const a = x + 0.877 * k,
      c = k < 0 ? 0xffce7e : k ? cream : tint;
    orb(c, a, 1.061, z, 0.374, 0.308, 0.322);
    for (const s of [-1, 1]) {
      orb(c, a + 0.194 * s, 1.32, z, 0.108, 0.197, 0.101, -s * 0.25);
      orb(dark, a + 0.138 * s, 1.1, z + 0.294, 0.046);
      orb(0xff9479, a + 0.211 * s, 1, z + 0.26, 0.06, 0.036, 0.029);
    }
    orb(dark, a, 1.021, z + 0.322, 0.045, 0.028, 0.022);
    log(k ? 0xe74d36 : 0x317993, a, 0.393, z + 0.464, 0.083, 0.395);
  }
}
function checks({ box }, x) {
  for (let j = 0; j < 20; j++)
    for (let k = 0; k < 2; k++)
      box((j + k) % 2 ? cream : dark, x + k * 0.34, 0.069, (j - 9.5) * 0.34, 0.34, 0.019, 0.34);
}
export function finishLine(scene, part) {
  const goal = part(scene, null, (g) => {
    checks(g, 0);
    const { rod, orb, box } = g;
    for (const s of [-1, 1]) {
      rod(wood, [0, 0, s * 3.61], [0, 2.16, s * 3.61], 0.048);
      orb(gold, 0, 2.19, s * 3.61, 0.109);
      for (let x = 0; x < 6; x++)
        for (let y = 0; y < 4; y++)
          box(
            (x + y) % 2 ? cream : dark,
            0.085 + x * 0.155,
            2 - y * 0.151,
            3.61 * s + 0.059 * Math.sin(x),
            0.161,
            0.156,
            0.067,
          );
    }
  });
  goal.name = 'finish';
  return goal;
}
export function circuit(scene, part, course) {
  const f = fields[course],
    t = tracks[course],
    rnd = random(840 + circuits.indexOf(course));
  const colors = [0xe9ad62, 0xdeb27c, 0xe4954b, 0xada9dd, 0x958aae, 0xf7c678];
  const lane = colors[circuits.indexOf(course)];
  part(scene, null, (g) => {
    const { box, rock, orb, log, rod } = g;
    box(course === 'lake' ? f.water : f.grass, 10, -0.235, 0, 150, 0.446, 95);
    box(wood, 10, -0.097, 0, 112, 0.225, 7.391);
    for (const side of [-1, 1]) {
      box(lane, 10, 0.015, side * 1.8, 112, 0.045, 3.37);
      box(cream, 10, 0.045, side * 3.364, 112, 0.03, 0.11);
      box(side < 0 ? 0x147497 : 0xc84229, 10, 0.038, side * 3.54, 112, 0.062, 0.216);
      for (let k = -8; k < 18; k++) {
        const x = k * 2.575;
        log(wood, x, 0.236, side * 3.811, 0.093, 0.64);
        log(cream, x, 0.571, side * 3.811, 0.106, 0.088);
        rod(0xeab970, [x, 0.29, side * 3.811], [x + 2.575, 0.29, side * 3.811], 0.046);
        box(cream, x, 0.063, side * 3.1, 0.087, 0.027, 0.391);
        if (side < 0 && k % 2 === 0) bunting(g, x, -6.575, t.flag);
        if (side < 0 && k % 4 === 1) stand(g, x, -4.944, t.flag);
        else if (k % 2 === 0)
          landmark(g, course, x + 0.14, side * (5.79 + rnd() * 1.284), 0.88 + rnd() * 0.4);
        for (let j = 0; j < 5; j++) {
          const u = x + j * 0.516,
            z = side * (4.26 + rnd() * 0.327);
          rock(j % 2 ? leaf : f.tree, u, 0.125, z, 0.302, 0.26, 0.36);
          if (j % 2 === 0) blossom(g, u, 0.343, z, 0.153, j % 3 ? cream : gold);
        }
      }
      for (let j = 0; j < 35; j++) {
        const x = j * 1.649 - 17.32,
          z = side * (9 + rnd() * 4.2);
        rock(f.tree, x, 0.414, z, 1.21, rnd() * 1.22 + 0.57, 1.578);
        orb(f.grass, x + 0.308, 0.591, z + 0.9, 0.711, 0.728, 0.923);
      }
    }
    for (let k = -22; k < 49; k++) {
      box(cream, k * 1.03, 0.056, 0, 0.564, 0.033, 0.102);
      const x = k * 1.03;
      for (let j = 0; j < 6; j++) {
        const z = (rnd() * 2 - 1) * 2.96;
        orb(j % 2 ? f.path : cream, x + rnd() * 0.9, 0.041, z, 0.051 + rnd() * 0.083, 0.007, 0.032);
      }
    }
    checks(g, -1.81);
  });
  const bits = part(scene, null, ({ orb }) => {
    for (let j = 0; j < 52; j++)
      orb(
        j % 4 ? cream : gold,
        (rnd() - 0.25) * 42,
        rnd() * 1.63 + 0.52,
        (j % 2 ? 1 : -1) * (rnd() * 2.83 + 3.11),
        0.044,
      );
  });
  return (t) => {
    bits.position.y = 0.225 * Math.cos(t * 1.6);
    bits.position.x = 0.55 * Math.sin(t * 0.73);
  };
}
