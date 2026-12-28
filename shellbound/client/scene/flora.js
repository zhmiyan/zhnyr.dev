import { random } from './shapes.js';
import { fields } from '../../content/scouts.js';
const tau = Math.PI * 2,
  cream = 0xfff5cf,
  green = 0x479453,
  brass = 0xf9b64d;
// Tiny flowers share one set of instanced primitives with each island.
export function blossom({ orb }, x, y, z, r, c) {
  for (let k = 0; k < 5; k++) {
    const a = (k * tau) / 5;
    orb(
      c,
      x + r * 0.63 * Math.sin(a),
      y,
      z + r * 0.63 * Math.cos(a),
      r * 0.42,
      r * 0.38,
      r * 0.59,
      0,
      0,
      a,
    );
  }
  orb(brass, x, y + 0.027, z, 0.45 * r, 0.36 * r, 0.45 * r);
}
export function pond(scene, part) {
  const rnd = random(896);
  const patch = part(scene, null, (g) => {
    const { box, log } = g;
    for (let j = 0; j < 320; j++) {
      const x = (rnd() - 0.5) * 38,
        z = (rnd() - 0.5) * 32,
        r = 0.09 + rnd() * 0.29;
      box(j % 2 ? 0x7ccdc4 : 0x459eaa, x, -0.69, z, r + 0.34, 0.014, 0.036);
      if (j % 3 === 0) {
        log(j % 2 ? 0x4c9f63 : 0x99be58, x, -0.635, z, r, 0.04, r * 0.76);
        if (j % 4 === 0) blossom(g, x, -0.55, z, r * 0.69, 0xffa6be);
      }
    }
  });
  patch.name = 'lily-pond';
  const sparks = part(scene, null, ({ orb }) => {
    for (let k = 0; k < 116; k++)
      orb(
        k % 3 ? 0xffce58 : cream,
        (rnd() - 0.5) * 16,
        0.2 + rnd() * 1.56,
        (rnd() - 0.5) * 17,
        0.018 + rnd() * 0.028,
      );
  });
  return (t, night) => {
    sparks.position.set(0.23 * Math.cos(t), 0.15 * Math.sin(t * 1.5), 0);
    sparks.visible = night;
    patch.position.x = 0.12 * Math.cos(t * 0.55);
  };
}
function shoots(g, id, x, z, sign) {
  const { orb, rod, cone, rock, log } = g;
  const f = fields[id];
  if (id === 'grove') {
    rod(0x884121, [x, 0, z], [x, 0.83, z], 0.08);
    rock(f.tree, x, 0.83, z, 0.4, 0.42, 0.45);
    rock(0xffa541, x - 0.12, 1.11, z, 0.35, 0.32, 0.31);
    for (let j = -1; j <= 1; j++)
      orb(j ? 0xe7391c : 0xffde53, x + j * 0.23, 0.93 + j * 0.19, z + 0.295, 0.119);
  } else if (id === 'peak') {
    for (let j = -1; j <= 1; j++) {
      const h = j ? 0.65 : 1.12;
      cone(j ? 0x816cca : 0x68e2e2, x + 0.22 * j, h * 0.52, z, 0.24, h, 0.23, -0.26 * j);
      cone(0xfff2e2, x + 0.282 * j, h * 0.89, z, 0.09, h * 0.3, 0.092, -0.26 * j);
    }
  } else if (id === 'hollow') {
    for (let j = 0; j < 2; j++) {
      const h = j ? 0.42 : 0.83,
        u = x + j * 0.24 * sign,
        v = z + j * 0.24;
      log(cream, u, h / 2, v, 0.069, h);
      orb(j ? 0xef5bac : 0x775adb, u, h, v, 0.27, 0.194, 0.26);
      for (const d of [-1, 1]) orb(0xffcf78, u + d * 0.11, h + 0.157, v + 0.067, 0.044);
    }
  } else if (id === 'cove') {
    rod(0x985b35, [x, 0, z], [x - sign * 0.16, 1.13, z], 0.081);
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7;
      orb(
        j % 2 ? 0x75c044 : f.tree,
        x + 0.28 * Math.sin(a) - sign * 0.14,
        1.16,
        z + 0.28 * Math.cos(a),
        0.142,
        0.077,
        0.37,
        0,
        0.18,
        a,
      );
    }
    orb(0x9d4527, x, 1, z + 0.1, 0.128);
  } else if (id === 'lake') {
    for (let j = -1; j <= 1; j++) {
      const d = 0.19 * j,
        h = j === 0 ? 1.14 : 0.87;
      rod(green, [x, 0, z], [x + d, h, z], 0.032);
      log(j ? 0xb15b28 : brass, x + d, h, z, 0.079, 0.305);
    }
  } else {
    for (let j = 0; j < 2; j++) {
      const h = j === 0 ? 0.92 : 0.55,
        u = x + 0.21 * j * sign;
      rod(green, [x, 0, z], [u, h, z + j * 0.17], 0.03);
      blossom(g, u, h, z + j * 0.17, j ? 0.19 : 0.24, j ? 0xff839d : cream);
      orb(green, u - 0.09, h * 0.6, z, 0.187, 0.068, 0.083, -0.57);
    }
  }
}
export function island(parent, part, id, i, wet) {
  const rng = random(221 + i),
    earth = fields[id],
    rose = [0xee627f, 0x80ccff, 0xff7b2b, 0xc7a1ff, 0xff91d4, 0xff9962][i];
  const pot = part(parent, null, (g) => {
    const { log, orb, rock, box, rod } = g;
    log(0x13565e, 0, -0.52, 0, 1.89, 0.38, 1.97);
    log(0x26868b, 0, -0.343, 0, 1.93, 0.405, 2);
    log(brass, 0, -0.237, 0, 1.966, 0.115, 2.027);
    log(0x164a4a, 0, -0.163, 0, 1.961, 0.055, 2.023);
    log(earth.grass, 0, -0.092, 0, 1.91, 0.185, 1.99);
    log(wet ? 0xbbd870 : earth.path, 0, 0.009, 0, 1.45, 0.022, 1.42);
    for (let j = 0; j < 38; j++) {
      const a = (tau * j) / 38,
        x = Math.sin(a),
        z = Math.cos(a);
      const r = 1.58 + rng() * 0.18;
      rock(
        j % 2 ? 0x71ac4b : 0x4b8b56,
        x * r,
        0.066,
        z * r,
        0.168 + rng() * 0.05,
        0.139 + rng() * 0.133,
        0.2,
      );
      if (j % 3 === 0 || (wet && j % 3 === 1))
        blossom(
          g,
          x * r,
          0.246,
          z * r,
          0.104 + rng() * 0.035,
          wet ? (j % 2 ? rose : cream) : 0xf7cb68,
        );
      if (j % 2 === 0) orb(0xffe89b, 1.935 * x, -0.342, 2.007 * z, 0.055);
    }
    for (let j = 0; j < 57; j++) {
      const a = j * 2.39,
        r = 0.46 + rng() * 0.89;
      orb(
        j % 3 ? earth.path : cream,
        Math.sin(a) * r,
        0.023,
        Math.cos(a) * r,
        0.038 + rng() * 0.022,
        0.012,
        0.04,
      );
    }
    for (const s of [-1, 1]) {
      shoots(g, id, s * 1.248, -0.73, s);
      for (let k = 0; k < 4; k++) {
        const x = s * (0.66 + 0.215 * k),
          z = -1.39 + 0.17 * k;
        box(cream, x, 0.273, z, 0.102, 0.48, 0.09, 0, 0, -0.43 * s);
      }
      for (const h of [0.15, 0.36])
        rod(0xe4af67, [0.56 * s, h, -1.44], [1.397 * s, h, -0.795], 0.041);
      for (let j = 0; j < 3; j++) {
        rock(
          j % 2 ? earth.tree : 0x649d4f,
          s * (1.47 - j * 0.18),
          0.153,
          -0.12 - j * 0.17,
          0.25,
          0.21,
          0.259,
        );
        if (wet)
          blossom(g, s * (1.46 - j * 0.18), 0.341, -0.07 - j * 0.17, 0.118, j ? rose : cream);
      }
    }
    for (let j = 0; j < 5; j++) {
      const z = 0.37 + j * 0.24;
      log(0xcb8747, 0, 0.036, z, 0.32, 0.028, 0.14);
      log(0xffde97, 0, 0.063, z, 0.311, 0.028, 0.123);
    }
    if (wet) {
      for (let j = 0; j < 5; j++) {
        const a = j * 0.24;
        const x = 1.333 * Math.sin(a),
          z = 1.336 * Math.cos(a);
        log(0x3e9aab, x, 0.038, z, 0.249, 0.023, 0.185);
        orb(0x73dfed, x, 0.056, z, 0.208, 0.009, 0.147);
      }
      blossom(g, 0.82, 0.11, 1.04, 0.094, 0xff9fb6);
    }
  });
  pot.name = (wet ? 'bloom:' : 'soil:') + id;
}
export function marker(scene, part) {
  return part(scene, null, ({ orb, log }) => {
    log(0xffc647, 0, -0.131, 0, 1.988, 0.066, 2.072);
    for (let j = 0; j < 34; j++) {
      const a = (tau * j) / 34;
      orb(0xffea84, 1.936 * Math.sin(a), -0.018, 2.014 * Math.cos(a), 0.057);
    }
  });
}
