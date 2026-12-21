import { dyes } from '../../content/lantern.js';
import { random } from './shapes.js';
const green = 0x99d789,
  cream = 0xffe7a5,
  ink = 0x351f29,
  blush = 0xfa9285;
export function puddle(parent, part, other, dye) {
  const {
    shell = other ? 0xae80c6 : 0xe47739,
    stripe = other ? 0xf1bbda : 0xffbd63,
    skin = other ? 0x82cfc1 : green,
  } = dyes[dye];
  const rng = random(70);
  part(parent, 'map', ({ orb, rod }) => {
    orb(0x7d853f, 0.12, 0.08, 0, 4.26, 0.09, 1.75);
    orb(cream, 0.1, 0.45, 0, 4.3, 0.56, 1.65);
    orb(skin, 0.08, 0.74, 0, 4.25, 0.67, 1.64);
    orb(skin, 2.9, 1.18, 0.2, 1.38, 0.87, 1.32, 0.54);
    for (let i = 0; i < 21; i++) {
      const a = i * 0.146 + 0.1;
      orb(cream, 0.12 + 4.16 * Math.cos(a), 0.32, 1.58 * Math.sin(a), 0.25, 0.17, 0.16);
    }
    for (let i = 0; i < 22; i++) {
      const a = rng() * 3,
        r = 0.045 + rng() * 0.09;
      orb(
        0x65ac70,
        0.08 + 4 * Math.cos(a),
        0.61 + rng() * 0.38,
        1.58 * Math.sin(a),
        r,
        r * 0.77,
        r * 0.74,
      );
    }
    orb(0xab4b28, 0, 2.32, 0, 2.68, 2.03, 1.95);
    orb(shell, 0.02, 2.38, 0.1, 2.64, 2.05, 1.95);
    // Raised cinnamon whorl on the curved shell.
    let prev;
    for (let i = 0; i <= 132; i++) {
      const u = i / 132,
        angle = u * 11.3 - 0.43,
        r = 0.035 + 0.885 * u;
      const p = [
        r * 2.62 * Math.cos(angle),
        2.38 + r * 2.02 * Math.sin(angle),
        0.1 + 1.94 * Math.sqrt(1 - r * r),
      ];
      const size = 0.087 + 0.086 * u;
      if (prev) rod(stripe, prev, p, size);
      if (i % 2 === 0) orb(stripe, ...p, size);
      prev = p;
    }
  });
  const head = part(
    parent,
    'map',
    ({ orb, rod }) => {
      orb(skin, 0, 0, 0, 1.16, 1, 1.12);
      orb(cream, 0, -0.52, 0.03, 0.96, 0.58, 0.91);
      for (const side of [-1, 1]) {
        const x = side * 0.62;
        rod(skin, [x * 0.72, 0.62, 0], [x, 1.67, -0.15], 0.14);
        orb(skin, x, 1.67, -0.15, 0.34);
        orb(ink, x, 1.71, 0.054, 0.249, 0.26, 0.173);
        orb(0xfffdf0, x - 0.064, 1.804, 0.203, 0.071);
        orb(0xffd286, x + 0.085, 1.66, 0.213, 0.037);
        orb(blush, side * 0.68, 0.02, 0.875, 0.214, 0.12, 0.075, 0, 0, side * 0.54);
        for (let j = 0; j < 3; j++)
          orb(0xb3ed9b, side * (0.78 + j * 0.11), 0.35 - j * 0.08, 0.65 - j * 0.1, 0.076);
      }
      for (let j = -8; j <= 8; j++) {
        const u = j / 8;
        orb(ink, u * 0.27, 0.02 + u * u * 0.128, 1.115 - u * u * 0.031, 0.036);
      }
      orb(0xf78079, 0, -0.037, 1.098, 0.103, 0.067, 0.036);
    },
    3.53,
    1.65,
    0.62,
  );
  head.rotation.y = 0.63;
  return head;
}
export function critter(parent, part, kind) {
  if (kind === 'hollow')
    return part(parent, 'trail', ({ orb, rod }) => {
      for (const s of [-1, 1]) {
        orb(0x515183, s * 0.49, 0.62, 0, 0.34, 0.61, 0.108, -s * 0.67);
        orb(0x72edc2, s * 0.48, 0.64, 0.03, 0.285, 0.52, 0.11, -s * 0.67);
        orb(0xbd86de, s * 0.44, 0.3, 0.012, 0.36, 0.238, 0.12, s * 0.36);
        orb(cream, s * 0.69, 0.88, 0.14, 0.118);
        rod(ink, [s * 0.13, 0.83, 0.12], [s * 0.31, 1.22, 0.13], 0.024);
        orb(0xffaf47, s * 0.31, 1.22, 0.13, 0.075);
      }
      orb(0xffb841, 0, 0.36, 0.12, 0.25, 0.31, 0.18);
      orb(cream, 0, 0.68, 0.18, 0.366, 0.32, 0.274);
      for (const s of [-1, 1]) {
        orb(ink, s * 0.125, 0.7, 0.44, 0.04, 0.06, 0.026);
        orb(blush, s * 0.205, 0.62, 0.398, 0.075, 0.044, 0.025);
      }
    });
  const fur = {
    kit: 0xfff8dd,
    neighbor: 0xd2b6ee,
    meadow: 0xf9be73,
    lake: 0x7fbee0,
    grove: 0xce7955,
    peak: 0xa8a1ed,
  }[kind];
  return part(
    parent,
    kind === 'kit' ? 'bag' : kind === 'neighbor' ? 'crew' : 'trail',
    ({ orb, cone, rod }) => {
      orb(fur, 0, 0.28, 0, 0.24, 0.28, 0.23);
      orb(fur, 0, 0.64, 0, 0.33, 0.295, 0.3);
      for (const s of [-1, 1]) {
        if (kind === 'lake' || kind === 'grove') orb(fur, 0.26 * s, 0.85, 0, 0.115, 0.117, 0.092);
        else cone(fur, 0.21 * s, 0.94, 0, 0.139, kind === 'meadow' ? 0.48 : 0.32, 0.13, -0.22 * s);
        orb(ink, 0.124 * s, 0.65, 0.28, 0.037, 0.054, 0.031);
        orb(blush, 0.204 * s, 0.596, 0.237, 0.051, 0.025, 0.025);
        orb(fur, 0.136 * s, 0.073, 0.044, 0.11, 0.088, 0.15);
      }
      orb(ink, 0, 0.586, 0.3, 0.039, 0.024, 0.021);
      orb(kind === 'neighbor' ? 0x4458be : 0xe04735, 0, 0.409, 0, 0.27, 0.078, 0.237);
      rod(fur, [-0.1, 0.2, -0.12], [-0.383, 0.37, -0.15], 0.061);
      orb(fur, -0.392, 0.39, -0.154, 0.072);
    },
  );
}
