import { swimmer } from './marine.js';
// Each recipe builds in local space, on the floor and facing the open wall.
const cream = 0xffefc6,
  oak = 0x783c26,
  gold = 0xffbd3d,
  plum = 0x4c2744,
  coral = 0xf25448,
  leaf = 0x188568;
const sides = [-1, 1];
function table({ log, box }, wood) {
  for (const s of sides)
    for (const d of sides) box(wood, s * 0.45, 0.24, d * 0.31, 0.114, 0.48, 0.114);
  log(wood, 0, 0.5, 0, 0.84, 0.14, 0.64);
  log(cream, 0, 0.586, 0, 0.71, 0.032, 0.53);
}
function cushion({ orb }, x, y, z, c, w = 0.32) {
  orb(c, x, y, z, w, w * 0.87, 0.19, x * 0.4);
  orb(cream, x, y, z + 0.183, 0.059);
}
function lamp({ log, orb, cone }, on) {
  log(oak, 0, 0.08, 0, 0.37, 0.145);
  log(gold, 0, 0.89, 0, 0.062, 1.65);
  orb(on ? 0xffe379 : cream, 0, 1.5, 0, 0.4);
  cone(on ? 0xffbc34 : coral, 0, 1.9, 0, 0.62, 0.94);
  orb(gold, 0, 2.31, 0, 0.1);
}
const build = {
  books({ box, orb }, t) {
    box(t.wood, 0, 0.99, -0.22, 1.52, 1.95, 0.18);
    box(oak, 0, 0.99, -0.115, 1.38, 1.85, 0.05);
    for (const s of sides) box(t.wood, s * 0.735, 0.98, 0, 0.12, 1.96, 0.72);
    for (let i = 0; i < 4; i++) {
      box(t.wood, 0, 0.089 + i * 0.615, 0, 1.65, 0.135, 0.8);
      if (i === 3) continue;
      for (let j = 0; j < 7; j++) {
        const c = [coral, cream, t.fabric, gold, 0x5b849c, leaf, t.accent][(j + i * 3) % 7],
          x = (j - 3) * 0.184,
          b = 0.156 + 0.615 * i,
          h = 0.326 + 0.06 * ((j * 2 + i) % 3);
        box(c, x, b + h / 2, 0.085, 0.164, h, 0.407);
        box(cream, x, b + 0.099, 0.297, 0.152, 0.035, 0.016);
      }
    }
    orb(gold, 0, 2.084, 0, 0.115);
    for (const s of sides) orb(coral, s * 0.204, 2.053, 0, 0.08);
  },
  sofa(g, t) {
    const { box, orb } = g;
    for (const s of sides)
      for (const d of sides) box(t.wood, s * 0.82, 0.16, d * 0.385, 0.16, 0.32, 0.16);
    box(t.fabric, 0, 0.42, 0, 2.31, 0.47, 1.06);
    orb(t.fabric, 0, 0.93, -0.423, 1.22, 0.648, 0.25);
    for (const s of sides) {
      orb(t.fabric, s * 1.043, 0.64, 0, 0.233, 0.38, 0.645);
      orb(cream, s * 0.42, 0.68, 0.081, 0.452, 0.14, 0.451);
      cushion(g, s * 0.47, 1.037, -0.006, s > 0 ? t.accent : gold, 0.336);
    }
    box(t.accent, 0.24, 0.694, 0.39, 0.43, 0.075, 0.48);
    box(t.accent, 0.24, 0.565, 0.607, 0.43, 0.33, 0.065);
    for (let i = 0; i < 4; i++) box(cream, 0.081 + i * 0.105, 0.409, 0.619, 0.043, 0.15, 0.05);
  },
  plant({ orb, log, rod }, t) {
    log(t.accent, 0, 0.39, 0, 0.422, 0.76);
    log(cream, 0, 0.7, 0, 0.49, 0.171);
    log(oak, 0, 0.795, 0, 0.422, 0.05);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        h = 1.1 + i * 0.075,
        r = 0.59 - i * 0.04,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      rod(leaf, [0, 0.78, 0], [x, h, z], 0.028);
      orb([leaf, 0x89bd44, 0x39af72][i % 3], x, h, z, 0.165, 0.42, 0.156, -x * 1.5, z * 1.44);
    }
  },
  lamp(g, t, night) {
    lamp(g, night);
  },
  plush({ orb, rod }) {
    orb(0x86c454, 0, 0.3, 0, 0.864, 0.297, 0.491);
    orb(0xe66c31, -0.235, 0.727, 0, 0.627, 0.598, 0.49);
    let prev;
    for (let i = 0; i < 27; i++) {
      const a = i * 0.32,
        r = 0.034 + 0.0148 * i,
        p = [-0.235 + Math.cos(a) * r, 0.746 + Math.sin(a) * r, 0.493 - r * r * 0.64];
      if (prev) rod(gold, prev, p, 0.052);
      prev = p;
    }
    orb(0xb2dd61, 0.568, 0.648, 0.203, 0.422, 0.454, 0.379);
    for (const s of sides) {
      const x = 0.568 + s * 0.145;
      orb(plum, x, 0.704, 0.55, 0.048, 0.069, 0.04);
      orb(coral, x, 0.59, 0.532, 0.076, 0.045, 0.042);
      rod(leaf, [x, 0.89, 0.2], [x + s * 0.086, 1.244, 0.2], 0.052);
      orb(0xb2dd61, x + s * 0.086, 1.244, 0.2, 0.084);
    }
    orb(plum, 0.568, 0.614, 0.58, 0.047, 0.027, 0.014);
  },
  tea(g, t) {
    table(g, t.wood);
    const { orb, log, rod } = g;
    orb(t.fabric, 0, 0.853, -0.142, 0.333, 0.264, 0.305);
    rod(t.fabric, [0.149, 0.8, -0.13], [0.499, 1.103, -0.15], 0.074);
    orb(gold, 0, 1.142, -0.145, 0.081);
    for (const s of sides) {
      log(t.accent, s * 0.403, 0.736, 0.247, 0.132, 0.233);
      log(oak, s * 0.403, 0.856, 0.247, 0.109, 0.012);
      orb(t.accent, s * 0.516, 0.738, 0.228, 0.082);
    }
  },
  scope({ rod, orb }, t) {
    for (const x of [-0.55, 0, 0.55])
      rod(t.wood, [x, 0, x === 0 ? -0.55 : 0.23], [0, 1.163, 0], 0.063);
    orb(gold, 0, 1.19, 0, 0.19);
    rod(plum, [-0.71, 0.934, 0], [0.71, 1.66, 0], 0.144);
    rod(gold, [0, 1.302, 0], [0.66, 1.635, 0], 0.209);
    rod(t.fabric, [0.64, 1.61, 0], [0.8, 1.694, 0], 0.244);
    rod(0x72e7ff, [0.79, 1.691, 0], [0.816, 1.704, 0], 0.18);
  },
  globe({ orb, log, rod }, t) {
    log(t.wood, 0, 0.127, 0, 0.46, 0.241);
    log(gold, 0, 0.349, 0, 0.125, 0.492);
    orb(0x355284, 0, 1.009, 0, 0.61);
    let p;
    for (let i = 0; i <= 24; i++) {
      const a = (i * Math.PI) / 12,
        x = 0.838 * Math.cos(a),
        v = [x, 1.022 + x * 0.32, 0.69 * Math.sin(a)];
      if (p) rod(gold, p, v, 0.047);
      p = v;
    }
    for (let i = 0; i < 10; i++) {
      const x = 0.434 * Math.cos(i * 1.8),
        y = 0.293 * Math.sin(i * 3.54);
      orb(i % 2 ? cream : gold, x, 1.14 + y, Math.sqrt(0.385 - x * x - (y + 0.13) ** 2), 0.049);
    }
  },
  tank({ box, orb, cone }, t, night, star) {
    box(t.wood, 0, 0.23, 0, 1.65, 0.46, 0.85);
    box(0x3ebfcd, 0, 1, 0, 1.552, 1.06, 0.76);
    box(t.wood, 0, 1.58, 0, 1.66, 0.146, 0.858);
    for (const s of sides) {
      const x = s * 0.235,
        y = 1 + s * 0.209;
      if (star) continue;
      orb(s === 1 ? gold : coral, x, y, 0.378, 0.258, 0.15, 0.104);
      cone(gold, x - 0.294, y, 0.37, 0.156, 0.27, -Math.PI / 2);
      orb(plum, x + 0.126, y + 0.022, 0.455, 0.037);
      orb(cream, x + 0.302, y + 0.136, 0.4, 0.039);
      orb(leaf, s * 0.662, 0.609, 0.39, 0.072, 0.251, 0.048, s * 0.182);
    }
  },
  shell({ orb, log }, t) {
    log(gold, 0, 0.26, 0, 0.218, 0.52);
    log(t.wood, 0, 0.086, 0, 0.423, 0.154);
    for (let i = -3; i <= 3; i++)
      orb(
        i % 2 ? 0xffa68b : 0xffceab,
        Math.sin(i * 0.38) * 0.533,
        0.758 + Math.cos(i * 0.38) * 0.413,
        -0.253,
        0.191,
        0.583,
        0.192,
        -i * 0.38,
      );
    orb(t.fabric, 0, 0.584, 0.055, 0.827, 0.244, 0.631);
    orb(cream, 0, 0.945, 0.052, 0.246);
  },
  shrooms({ orb, log }, t) {
    orb(leaf, 0, 0.177, 0, 0.914, 0.21, 0.644);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.487,
        h = i === 0 ? 1.185 : i > 0 ? 0.813 : 0.655,
        z = i === 0 ? -0.176 : 0.158;
      log(cream, x, h / 2, z, 0.117, h);
      orb([0xd86f9e, 0x796cda, 0x44d7cf][i + 1], x, h, z, 0.435, 0.312, 0.423);
      for (const s of sides) orb(cream, x + 0.163 * s, h + 0.164, z + 0.296, 0.072);
    }
  },
  clock({ box, log, orb, rod }, t) {
    box(t.wood, 0, 1, 0, 0.867, 2, 0.657);
    box(oak, 0, 0.627, 0.33, 0.608, 0.898, 0.035);
    rod(gold, [0, 1, 0.37], [0, 0.511, 0.37], 0.031);
    orb(gold, 0, 0.44, 0.39, 0.144);
    log(cream, 0, 1.554, 0.337, 0.385, 0.12, 0.385, 0, Math.PI / 2);
    for (const s of sides) {
      box(t.accent, s * 0.295, 2.129, 0, 0.85, 0.145, 0.88, -s * 0.628);
      rod(plum, [0, 1.554, 0.422], [s * 0.162, 1.671, 0.422], 0.028);
    }
  },
  ship({ orb, box, rod }, t) {
    box(t.wood, 0, 0.115, 0, 1.64, 0.23, 0.74);
    rod(gold, [0, 0.209, 0], [0, 0.972, 0], 0.061);
    orb(t.wood, 0, 0.664, 0, 0.555, 0.227, 0.328);
    for (const s of sides) rod(gold, [0.283 * s, 0.692, 0], [0.45 * s, 1.353, 0], 0.025);
    orb(t.accent, 0, 1.478, 0, 0.893, 0.5, 0.494);
    orb(cream, 0, 1.478, 0, 0.554, 0.506, 0.505);
    orb(t.fabric, 0, 1.478, 0, 0.205, 0.516, 0.515);
    box(t.wood, -0.814, 1.436, 0, 0.276, 0.66, 0.084, -0.265);
  },
  cloud({ orb, box }, t) {
    box(t.fabric, 0, 0.36, 0, 1.934, 0.452, 1.279);
    for (let i = -2; i <= 2; i++) {
      orb(cream, i * 0.393, 0.61, -0.463, 0.38, 0.61 - 0.075 * Math.abs(i), 0.39);
      orb(cream, i * 0.391, 0.427, 0.532, 0.354, 0.303, 0.274);
    }
    orb(t.accent, 0.49, 0.878, -0.103, 0.39, 0.19, 0.421);
    orb(0xfffbeb, -0.362, 0.717, 0.061, 0.56, 0.146, 0.482);
  },
  cake(g, t) {
    table(g, t.wood);
    const { log, orb } = g;
    log(t.accent, 0, 0.84, 0, 0.56, 0.458);
    log(cream, 0, 1.028, 0, 0.57, 0.135);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      orb(coral, Math.sin(a) * 0.39, 1.136, Math.cos(a) * 0.39, 0.099);
    }
    log(gold, 0, 1.273, 0, 0.05, 0.384);
    orb(0xff9727, 0, 1.561, 0, 0.066, 0.148, 0.066);
  },
  bunting({ orb, rod, box }, t) {
    box(gold, 0, 0.138, 0, 0.496, 0.272, 0.472);
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.46,
        h = 1.927 - Math.abs(i) * 0.455;
      rod(cream, [0, 0.22, 0], [x, h, 0], 0.014);
      orb([t.accent, gold, t.fabric][i + 1], x, h, 0, 0.37, 0.51, 0.355);
      orb(cream, x + 0.11, h + 0.245, 0.275, 0.057, 0.09, 0.048);
    }
  },
};
export function furnishing(parent, part, id, x, z, t, night, star) {
  const piece = part(
    parent,
    null,
    (g) => {
      g.orb(0x925634, 0, 0.013, 0, 0.832, 0.018, 0.546);
      build[id](g, t, night, star);
    },
    x,
    0.024,
    z,
  );
  piece.rotation.y = x < -1 ? 0.46 : x > 1 ? -0.11 : 0.058;
  if (id === 'tank' && star) {
    const fish = swimmer(piece, part, star);
    fish.position.set(0, 1, 0.5);
    fish.scale.setScalar(1.168);
  }
  piece.name = 'decor:' + id;
}
