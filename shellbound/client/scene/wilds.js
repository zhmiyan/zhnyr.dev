import { fields, border } from '../../content/scouts.js';
import { random } from './shapes.js';
import { canStand } from '../../core/stride.js';
const tau = Math.PI * 2,
  cream = 0xffefb9,
  wood = 0x8e4e2e;
// Low ground-cover is decorative. Tall props use the same footprints as stride().
function outcrop(g, place, x, z, r, index) {
  const { orb, cone, rod, log, rock } = g;
  const { tree } = fields[place];
  log(tree, x, 0.04, z, r, 0.15, r);
  for (let n = 0; n < 8; n++) {
    const a = (n * tau) / 8;
    rock(
      place === 'peak' ? 0xc5ccff : tree,
      x + r * 0.68 * Math.cos(a),
      0.15,
      z + r * 0.68 * Math.sin(a),
      r * 0.31,
      0.24,
      r * 0.29,
    );
  }
  if (place === 'peak') {
    for (const j of [-1, 0, 1]) {
      const h = j === 0 ? 2.03 : 1.15;
      cone(0x6d5aa0, x + j * r * 0.38, h / 2, z, 0.41 * r, h, 0.47 * r, 0.13 * j);
      cone(
        j ? 0x93f4ed : 0xffdfb9,
        x + j * r * 0.335,
        h * 0.84,
        z,
        0.16 * r,
        h * 0.35,
        0.19 * r,
        0.13 * j,
      );
    }
  } else if (place === 'hollow') {
    for (const j of [-1, 1]) {
      const dx = x + j * r * 0.32,
        dz = z - j * 0.23,
        h = j === 1 ? 1.42 : 0.75;
      log(cream, dx, h * 0.47, dz, 0.135, h);
      orb(0xffac57, dx, h, dz, 0.54 * r, 0.15, 0.52 * r);
      orb(j === 1 ? 0x9750b4 : 0xe05181, dx, h + 0.18, dz, 0.56 * r, 0.32, 0.54 * r);
      for (let k = 0; k < 5; k++)
        orb(
          0xfff6ab,
          dx + 0.365 * r * Math.cos(k * 1.257),
          h + 0.434,
          dz + 0.34 * r * Math.sin(k * 1.257),
          0.068,
        );
    }
  } else if (place === 'cove') {
    rod(wood, [x, 0, z], [x - 0.15, 1.66, z], 0.103);
    for (let k = 0; k < 7; k++) {
      const a = (k * tau) / 7;
      orb(
        k % 2 ? tree : 0x62c95f,
        x + 0.49 * r * Math.sin(a) - 0.11,
        1.61,
        z + 0.49 * r * Math.cos(a),
        0.22,
        0.13,
        0.57 * r,
        0,
        0.32,
        a,
      );
    }
    orb(0x994420, x, 1.41, z + 0.18, 0.16);
  } else if (place === 'lake') {
    for (let k = -2; k <= 2; k++) {
      const a = k * 0.25 * r,
        dz = z + Math.cos(k * 2) * 0.29;
      rod(0x98ba53, [x + a, 0, dz], [x + a * 1.23, 1.35, dz], 0.041);
      log(0x9f5033, x + a * 1.23, 1.26, dz, 0.092, 0.46);
    }
    rock(0x9eb8a9, x + 0.25, 0.38, z + 0.31, 0.53, 0.45, 0.42);
  } else {
    const orchard = place === 'grove';
    log(wood, x, 0.61, z, 0.198, 1.26, 0.2);
    for (let j = -1; j <= 1; j++) {
      const h = 1.29 + (j === 0 ? 0.42 : 0);
      rock(
        orchard ? (j === 0 ? 0xffac37 : tree) : j === 0 ? 0x7bc747 : tree,
        x + j * r * 0.39,
        h,
        z,
        r * 0.52,
        0.64,
        r * 0.61,
      );
      if (orchard || index % 2 === 0)
        orb(orchard ? 0xd52c29 : 0xffb6ad, x + j * r * 0.36, h, z + r * 0.51, 0.129);
    }
  }
}
function water(g, place, x, z, r) {
  const { log, orb, box, rock } = g,
    field = fields[place];
  log(field.path, x, 0.021, z, r + 0.17, 0.05, r + 0.17);
  log(0xc4f2d3, x, 0.058, z, r + 0.046, 0.036, r + 0.046);
  log(field.water, x, 0.088, z, r, 0.025, r);
  for (let k = 0; k < 16; k++) {
    const a = 2.39 * k;
    box(
      k % 2 ? 0xc5f2f9 : 0x8bdee7,
      x + Math.sin(a) * r * (0.38 + (k % 3) * 0.17),
      0.112,
      z + Math.cos(a) * 0.75 * r,
      0.14 + (k % 4) * 0.088,
      0.01,
      0.035,
    );
    if (k % 3 === 0)
      rock(
        k % 2 ? 0xab9d85 : 0xd4c495,
        x + r * Math.cos(a),
        0.1,
        z + r * Math.sin(a),
        0.2,
        0.147,
        0.17,
      );
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.49 * r,
      v = z + 0.31 * s;
    if (place === 'cove' || place === 'peak') {
      for (let k = 0; k < 5; k++) {
        const a = (k * tau) / 5;
        orb(
          place === 'peak' ? 0xdcf5ff : 0xf57f50,
          u + 0.082 * Math.sin(a),
          0.15,
          v + 0.082 * Math.cos(a),
          0.056,
          0.05,
          0.12,
          0,
          0,
          a,
        );
      }
    } else {
      log(0x46965f, u, 0.128, v, 0.273, 0.028, 0.259);
      for (let k = 0; k < 5; k++)
        orb(
          s < 0 ? 0xffb7d9 : cream,
          u + 0.082 * Math.sin(k * 1.256),
          0.193,
          v + 0.082 * Math.cos(k * 1.256),
          0.083,
          0.08,
          0.098,
        );
      orb(0xffba41, u, 0.24, v, 0.057);
    }
  }
}
export function wilds(scene, part, place) {
  const f = fields[place],
    rng = random(150 + Object.keys(fields).indexOf(place)),
    night = ['peak', 'hollow'].includes(place);
  const { x: bx, z: bz } = border;
  part(scene, null, (g) => {
    const { box, orb, log, cone, rock, rod } = g;
    box(f.water, 0, -0.64, 0, 180, 0.18, 140);
    // Raised island with a timber retaining wall. A low fence shows the walking limit.
    box(wood, 0, -0.36, 0, bx * 2 + 1.1, 0.55, bz * 2 + 1.1);
    box(f.grass, 0, -0.093, 0, bx * 2 + 0.97, 0.185, bz * 2 + 0.97);
    for (const sign of [-1, 1])
      for (const axis of [0, 1]) {
        const span = axis ? bz : bx,
          across = axis ? bx : bz;
        const pos = (t, h, offset) =>
          axis ? [sign * (across + offset), h, t] : [t, h, sign * (across + offset)];
        rod(0xca8d4c, pos(-span, 0.24, 0.31), pos(span, 0.24, 0.31), 0.044);
        for (let i = -span; i <= span; i += 1.5) {
          log(wood, ...pos(i, 0.19, 0.31), 0.084, 0.39);
          log(cream, ...pos(i, 0.4, 0.31), 0.094, 0.065);
          rock(f.tree, ...pos(i, -0.25, 0.72), 0.83, 0.44, 0.82);
          if (i % 3 === 0) orb(0xffc642, ...pos(i, 0.526, 0.31), 0.105);
        }
      }
    for (let j = 0; j < 180; j++) {
      const a = rng() * tau,
        d = 1.2 + rng() * 1.58;
      box(
        0xc8f4f3,
        bx * d * Math.cos(a),
        -0.537,
        bz * d * Math.sin(a),
        rng() * 0.68 + 0.14,
        0.01,
        0.065,
      );
    }
    // A winding trail to each hiding place, with a hand-painted stepping-stone edge.
    for (const [k, b] of f.babies.entries()) {
      for (let j = 0; j <= 22; j++) {
        const t = j / 22,
          sway = 0.24 * Math.sin(6 * t + k) * Math.sin(Math.PI * t);
        const x = b.x * t + sway,
          z = b.z * t - sway;
        log(
          f.path,
          x,
          0.005 + k * 0.003 + j * 0.00028,
          z,
          0.58 + rng() * 0.13,
          0.018,
          0.56 + rng() * 0.13,
        );
        if (j % 2) orb(cream, x + 0.36, 0.026, z + 0.16, 0.1 + rng() * 0.11, 0.019, 0.077);
      }
      log(f.path, b.x, 0.014, b.z, 0.95, 0.024);
      for (let j = 0; j < 7; j++) {
        const a = j * 0.897;
        orb(
          j % 2 ? cream : b.shell,
          b.x + 0.8 * Math.sin(a),
          0.107,
          b.z + 0.8 * Math.cos(a),
          0.093,
        );
      }
    }
    for (const [x, z, r] of f.pools) water(g, place, x, z, r);
    f.islands.forEach(([x, z, r], index) => outcrop(g, place, x, z, r, index));
    for (let k = 0; k < 460; k++) {
      const x = (rng() * 2 - 1) * (bx - 0.24),
        z = (rng() * 2 - 1) * (bz - 0.24);
      if (
        !canStand(place, x, z) ||
        Math.hypot(x, z) < 1.68 ||
        f.babies.some((b) => Math.hypot(b.x - x, b.z - z) < 1.1)
      )
        continue;
      const tint = [cream, 0xffbd3d, 0xff7788, 0xb8eefe][k % 4];
      if (k % 4 === 0) {
        rock(night ? 0x88a6d3 : 0xc1b796, x, 0.025, z, 0.157, 0.074, 0.123);
        continue;
      }
      if (place === 'cove') {
        orb(k % 3 ? cream : 0xe8775b, x, 0.052, z, 0.095, 0.052, 0.075);
        continue;
      }
      for (const s of [-1, 1])
        cone(f.tree, x + s * 0.055, 0.091, z, 0.052, 0.18 + rng() * 0.083, 0.044, -0.35 * s);
      if (k % 3 === 1) {
        for (let j = 0; j < 4; j++)
          orb(tint, x + 0.055 * Math.cos(j * 1.571), 0.212, z + 0.055 * Math.sin(j * 1.571), 0.047);
        orb(0xffb536, x, 0.239, z, 0.042);
      }
    }
    // A brass bell and picnic circle mark home; the walking surface stays clear.
    log(0xc97d40, 0, 0.034, 0, 1.45, 0.044);
    log(0xffd073, 0, 0.061, 0, 1.36, 0.018);
    log(0xffecae, 0, 0.071, 0, 1.21, 0.012);
    rod(wood, [-0.91, 0.04, -0.65], [-0.91, 1.96, -0.65], 0.053);
    orb(0xffcf3d, -0.91, 1.98, -0.65, 0.112);
    for (const s of [-1, 1]) {
      const x = 1.18 * s;
      box(0xae4b31, x, 0.147, -0.9, 0.53, 0.268, 0.366);
      for (let j = 0; j < 4; j++)
        orb(j % 2 ? cream : 0xfda145, x - 0.179 + j * 0.131, 0.324, -0.9, 0.112);
    }
  });
  const banner = part(
    scene,
    null,
    ({ box, orb }) => {
      for (let k = 0; k < 9; k++)
        box(
          k % 3 === 0 ? 0xffbd21 : 0xffd639,
          0.05 + k * 0.098,
          0,
          0,
          0.104,
          0.59 - k * 0.061,
          0.065,
        );
      orb(0xfff3c1, 0.25, 0, 0.051, 0.123, 0.123, 0.028);
    },
    -0.91,
    1.56,
    -0.65,
  );
  banner.name = 'gold-flag';
  const light = part(scene, null, ({ orb }) => {
    for (let j = 0; j < 64; j++)
      orb(
        j % 2 ? cream : 0xffc434,
        (rng() * 2 - 1) * bx,
        0.38 + rng() * 1.35,
        (rng() * 2 - 1) * bz,
        night ? 0.051 : 0.026,
      );
  });
  return (t) => {
    banner.rotation.y = Math.sin(t * 3.1) * 0.28;
    light.position.y = 0.21 * Math.sin(t * 1.89);
    light.position.x = 0.19 * Math.sin(t);
  };
}
