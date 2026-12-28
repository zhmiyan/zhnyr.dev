import { fields } from '../../content/scouts.js';
import { roofs } from '../../content/haven.js';
import { lit } from '../../core/haven.js';
import { hatchling } from './hatchling.js';
import { blossom, island } from './flora.js';
const tau = Math.PI * 2,
  cream = 0xfff3c4,
  ink = 0x522e28,
  plank = 0x994528,
  leaf = 0x559b37,
  gold = 0xffba32;
function roof({ orb, rod, log }, type) {
  const paint = roofs[type].color;
  log(ink, 0, 0.015, 0, 0.803, 0.125, 0.762);
  if (type === 'cap') {
    orb(0xffae68, 0, 0.069, 0, 0.964, 0.189, 0.866);
    orb(paint, 0, 0.201, 0, 0.996, 0.429, 0.911);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        r = Math.sqrt((i + 0.5) / 12) * 0.97;
      orb(
        cream,
        0.96 * r * Math.cos(a),
        0.198 + 0.425 * Math.sqrt(1 - r * r),
        r * 0.895 * Math.sin(a),
        0.135,
        0.057,
        0.119,
        0,
        -0.48 * r,
        Math.PI / 2 - a,
      );
    }
    orb(cream, 0, 0.627, 0, 0.123, 0.036, 0.113);
  } else if (type === 'nut') {
    orb(0x874222, 0, 0.145, 0, 0.903, 0.51, 0.857);
    for (let ring = 0; ring < 3; ring++) {
      const r = 0.811 - ring * 0.126,
        n = 16 - ring * 2;
      for (let j = 0; j < n; j++) {
        const a = (tau * (j + ring * 0.33)) / n;
        orb(
          j % 2 ? 0xd9843a : paint,
          r * Math.sin(a),
          0.09 + ring * 0.19,
          r * Math.cos(a),
          0.192,
          0.135,
          0.15,
          0,
          0.26,
          a,
        );
      }
    }
    rod(ink, [0, 0.55, 0], [0.175, 0.795, -0.024], 0.086);
    orb(leaf, -0.171, 0.656, 0.062, 0.261, 0.061, 0.131, -0.2);
  } else {
    orb(0x45438c, 0, 0.193, 0, 0.79, 0.441, 0.74);
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10;
      orb(
        j % 2 ? 0xa48bed : paint,
        0.53 * Math.sin(a),
        0.227,
        0.53 * Math.cos(a),
        0.297,
        0.171,
        0.571,
        0,
        0.588,
        a,
      );
      orb(leaf, 0.195 * Math.sin(a), 0.57, 0.195 * Math.cos(a), 0.088, 0.075, 0.287, 0, 0.32, a);
    }
    orb(gold, 0, 0.705, 0, 0.132);
  }
}
function house(parent, part, id, p) {
  const on = lit(p);
  part(
    parent,
    null,
    (g) => {
      const { orb, log, box, rod } = g;
      log(ink, 0, 0.076, 0, 0.784, 0.128, 0.709);
      log(p.roof === 'nut' ? 0xf4bc71 : cream, 0, 0.593, 0, 0.72, 1.011, 0.685);
      for (let k = 0; k < 11; k++) {
        const a = (tau * k) / 11;
        orb(0xc5814c, 0.719 * Math.sin(a), 0.126, 0.67 * Math.cos(a), 0.124, 0.107, 0.092);
      }
      for (const [radius, depth, c] of [
        [0.325, 0.661, ink],
        [0.272, 0.702, p.roof === 'nut' ? 0x246956 : plank],
      ]) {
        box(c, 0, 0.313, depth, 2 * radius, 0.516, 0.073);
        orb(c, 0, 0.565, depth, radius, radius, 0.038);
      }
      for (const x of [-0.107, 0.107]) box(ink, x, 0.36, 0.74, 0.018, 0.51, 0.016);
      orb(gold, 0.166, 0.371, 0.778, 0.052);
      for (const s of [-1, 1]) {
        const x = 0.518 * s;
        orb(plank, x, 0.536, 0.484, 0.183, 0.195, 0.115);
        orb(on ? 0xffff83 : 0x77dadb, x, 0.543, 0.562, 0.141, 0.146, 0.074);
        box(ink, x, 0.545, 0.642, 0.28, 0.024, 0.018);
        box(ink, x, 0.545, 0.638, 0.023, 0.284, 0.014);
        box(0xa33d25, x, 0.291, 0.572, 0.364, 0.123, 0.128);
        for (let j = 0; j < 3; j++)
          orb(j % 2 ? 0xed6456 : leaf, x + (j - 1) * 0.11, 0.366, 0.574, 0.076);
        rod(0x81482c, [s * 0.89, 0.02, 0.55], [s * 0.89, 0.681, 0.55], 0.034);
        log(plank, s * 0.89, 0.591, 0.55, 0.102, 0.15);
        orb(on ? 0xffe045 : 0xff9079, s * 0.89, 0.753, 0.55, 0.128);
        if (on) orb(0xfffab1, s * 0.89, 0.782, 0.598, 0.097);
      }
      orb(ink, 0, 0.639, 0.75, 0.132, 0.126, 0.039);
      orb(on ? 0xffea66 : 0x7bd1d9, 0, 0.641, 0.781, 0.097, 0.093, 0.03);
      log(0x74402f, 0.6, 1.236, -0.225, 0.114, 0.674);
      log(0xd49457, 0.6, 1.592, -0.225, 0.161, 0.127);
      log(ink, 0.6, 1.662, -0.225, 0.098, 0.02);
    },
    0,
    0.02,
    -0.502,
  );
  part(parent, null, (g) => roof(g, p.roof), 0, 1.055, -0.502).name = 'roof:' + p.roof;
  if (on) {
    part(parent, null, ({ rod, orb }) => {
      let prev;
      for (let j = 0; j <= 14; j++) {
        const a = (j - 7) * 0.18;
        const point = [
          Math.sin(a) * 1.023,
          1.15 - 0.096 * Math.cos(a * 4),
          Math.cos(a) * 0.929 - 0.5,
        ];
        if (prev) rod(ink, prev, point, 0.015);
        prev = point;
        const [x, y, z] = point;
        orb(j % 3 === 0 ? 0xff8064 : 0xffd64a, x, y - 0.051, z, 0.067);
        orb(0xfff5bb, x, y - 0.028, z + 0.032, 0.041);
      }
    }).name = 'welcome:' + id;
  }
}
function empty(g, wet) {
  const { orb, log, rod, box } = g;
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    box(
      j % 2 ? 0xa88960 : 0xc6ab84,
      Math.sin(a) * 0.574,
      0.215,
      Math.cos(a) * 0.574,
      0.309,
      0.36,
      0.172,
      0,
      0,
      a,
    );
  }
  log(0x593a29, 0, 0.191, 0, 0.511, 0.29);
  log(wet ? 0x59d6e4 : 0x855437, 0, 0.35, 0, 0.506, 0.033);
  for (const s of [-1, 1]) rod(plank, [s * 0.615, 0, 0], [s * 0.615, 1.05, 0], 0.058);
  rod(ink, [-0.731, 0.977, 0], [0.731, 0.977, 0], 0.053);
  rod(0xcc9744, [0, 0.97, 0], [0, 0.704, 0], 0.021);
  log(plank, 0, 0.635, 0, 0.146, 0.21);
  log(gold, 0, 0.711, 0, 0.154, 0.031);
  orb(leaf, -0.42, 1.04, 0, 0.238, 0.041, 0.123, 0.28);
  blossom(g, -0.6, 1.097, 0, 0.158, wet ? 0xff6999 : cream);
  if (wet)
    for (const s of [-1, 1]) {
      log(leaf, s * 0.267, 0.376, 0.179, 0.138, 0.023);
      blossom(g, s * 0.267, 0.402, 0.179, 0.093, 0xff9ba7);
    }
}
export function neighborhood(parent, part, id, index, p) {
  island(parent, part, id, index, p?.wet);
  if (!p?.roof) {
    part(parent, null, (g) => empty(g, p?.wet), 0, 0, -0.25);
    return null;
  }
  house(parent, part, id, p);
  const kids = fields[id].babies.map((b, j) => {
    const little = hatchling(parent, part, b.id),
      gift = p.gifts[b.id];
    little.scale.setScalar(0.68);
    const x = (j - 1) * 0.91,
      z = j === 1 ? 0.948 : 0.657;
    const shadow = part(parent, null, ({ orb }) => orb(0x847043, 0, 0, 0, 0.37, 0.02, 0.18));
    if (gift)
      part(little, null, (g) => {
        const c = gift === 'guest' ? 0x65dffc : 0xff92b2;
        blossom(g, -0.17, 0.78, -0.032, 0.143, c);
        g.orb(leaf, -0.299, 0.723, 0.027, 0.127, 0.052, 0.047, -0.4);
      });
    return (t) => {
      const a = t * 0.92 + index * 0.42 + j * 2.22;
      const px = x + 0.137 * Math.sin(a),
        pz = z + 0.143 * Math.cos(a * 0.72);
      little.position.set(px, 0.147 + 0.02 * Math.sin(a * 3), pz);
      little.rotation.set(-0.394, 0.384 * Math.cos(a), 0.035 * Math.sin(2 * a));
      shadow.position.set(px, 0.089, pz);
    };
  });
  return (t) => kids.forEach((move) => move(t));
}
