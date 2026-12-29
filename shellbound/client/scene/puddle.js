import { dyes } from '../../content/lantern.js';
import { random } from './shapes.js';
const green = 0x99d789,
  cream = 0xffe7a5,
  ink = 0x351f29,
  blush = 0xfa9285;
export function toque({ log, orb, box }) {
  log(0xfff7dc, 0, 0.174, 0, 0.453, 0.365);
  log(0xdd512e, 0, 0.056, 0, 0.461, 0.107);
  for (let i = -1; i <= 1; i++)
    orb(0xfffbea, i * 0.33, 0.448 - 0.081 * Math.abs(i), 0, 0.318, 0.319, 0.419);
  for (const s of [-1, 1]) orb(0xfff1d2, s * 0.139, 0.41, 0.269, 0.218, 0.241, 0.223);
  box(0xffb727, 0, 0.065, 0.465, 0.139, 0.139, 0.031, 0.785);
}
const hats = {
  aviator({ box, orb, log, rod }) {
    orb(0x86482d, 0, 0.086, 0, 0.566, 0.294, 0.467);
    log(0x562d22, 0, 0.097, 0, 0.555, 0.13, 0.473);
    box(0xfcb447, 0, 0.16, 0.471, 0.257, 0.069, 0.051);
    for (const s of [-1, 1]) {
      orb(0xffc44a, s * 0.244, 0.159, 0.415, 0.209, 0.188, 0.089);
      orb(0x194762, s * 0.244, 0.159, 0.48, 0.165, 0.141, 0.06);
      orb(0x7adee5, s * 0.244, 0.193, 0.505, 0.131, 0.083, 0.053);
      rod(0xf0ffff, [s * 0.243 - 0.079, 0.189, 0.563], [s * 0.243 - 0.021, 0.243, 0.56], 0.021);
      orb(0x733922, s * 0.528, -0.062, 0.014, 0.091, 0.225, 0.235);
    }
  },
  chef: toque,
  sailor({ log, orb, rod }) {
    const navy = 0x203e65,
      gold = 0xffbd39;
    orb(navy, 0, 0.015, 0.19, 0.57, 0.067, 0.44);
    log(navy, 0, 0.103, 0, 0.53, 0.235, 0.39);
    log(gold, 0, 0.07, 0, 0.543, 0.044, 0.405);
    orb(0xfffcef, 0, 0.255, -0.038, 0.65, 0.211, 0.475, 0.08);
    // A tiny brass anchor sewn to the navy cockade.
    orb(navy, 0, 0.214, 0.414, 0.166, 0.168, 0.047);
    rod(gold, [0, 0.116, 0.47], [0, 0.305, 0.47], 0.024);
    rod(gold, [-0.069, 0.247, 0.47], [0.069, 0.247, 0.47], 0.021);
    for (const s of [-1, 1]) rod(gold, [0, 0.12, 0.47], [s * 0.093, 0.177, 0.47], 0.022);
  },
  flower({ orb, log }) {
    orb(0xffcd69, 0, 0.02, 0, 0.868, 0.087, 0.566);
    orb(0xffda81, 0, 0.119, 0, 0.53, 0.31, 0.36);
    log(0xe54367, 0, 0.152, 0, 0.531, 0.12, 0.371);
    for (const s of [-1, 1])
      orb(0x2a9c70, -0.29 + 0.21 * s, 0.205, 0.325, 0.095, 0.171, 0.047, -s * 1.12);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      orb(
        0xfffbe7,
        -0.29 + 0.139 * Math.cos(a),
        0.224 + 0.139 * Math.sin(a),
        0.412,
        0.12,
        0.078,
        0.067,
        a,
      );
    }
    orb(0xff982d, -0.29, 0.224, 0.476, 0.1);
  },
  crown({ log, cone, orb, rock }) {
    const gold = 0xffb32b;
    log(gold, 0, 0.112, 0, 0.441, 0.266, 0.34);
    log(0xffdf57, 0, 0.039, 0, 0.484, 0.087, 0.387);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        x = 0.363 * Math.sin(a),
        z = 0.263 * Math.cos(a);
      cone(gold, x, 0.32, z, 0.195, 0.357, 0.146, 0, 0, a);
      orb(0xfff297, x, 0.5, z, 0.069);
    }
    rock(0xd82455, 0, 0.241, 0.389, 0.119, 0.153, 0.072);
    for (const s of [-1, 1]) rock(0x36b8b0, 0.313 * s, 0.18, 0.25, 0.072);
  },
};

export function puddle(parent, part, other, dye = 'classic', hat, flying = false) {
  const {
    shell = other ? 0xae80c6 : 0xe47739,
    stripe = other ? 0xf1bbda : 0xffbd63,
    skin = other ? 0x82cfc1 : green,
  } = dyes[dye];
  const rng = random(70);
  part(parent, 'map', ({ orb, rod }) => {
    if (!flying) orb(0x7d853f, 0.12, 0.08, 0, 4.26, 0.09, 1.75);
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
  if (Object.hasOwn(hats, hat)) {
    const accessory = part(head, 'map', hats[hat], 0, 0.917, 0.304);
    accessory.name = 'hat:' + hat;
    accessory.rotation.z = -0.107;
  }
  head.rotation.y = 0.63;
  return head;
}
function button({ orb, rod, cone }) {
  const red = 0xef392e,
    coral = 0xff6951;
  // A barley-sugar spiral, tilted out over the little crab's shoulder.
  orb(0xffbe63, -0.095, 0.537, -0.129, 0.424, 0.432, 0.335);
  for (let j = 0; j <= 32; j++) {
    const a = j * 0.277,
      r = 0.018 + j * 0.011;
    orb(
      0xffefd0,
      -0.095 + r * Math.cos(a),
      0.537 + r * Math.sin(a),
      -0.128 + 0.336 * Math.sqrt(1 - (r / 0.43) ** 2),
      0.036 + j * 0.001,
    );
  }
  orb(red, 0, 0.283, 0.206, 0.351, 0.234, 0.234);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 0.19 - i * 0.143,
        x = s * (0.38 + 0.058 * Math.sin(i * 2));
      rod(red, [0, 0.22, z], [x, 0.151, z], 0.05);
      rod(coral, [x, 0.151, z], [x * 1.18, 0.026, z], 0.044);
    }
    // Split pincers, with one big waving claw.
    const x = s * 0.459,
      y = s === -1 ? 0.445 : 0.314;
    rod(red, [s * 0.19, 0.21, 0.239], [x, y, 0.354], 0.061);
    orb(red, x, y, 0.354, 0.152, 0.144, 0.119);
    for (const p of [-1, 1])
      cone(coral, x + p * 0.088, y + 0.124, 0.354, 0.086, 0.195, 0.084, -p * 0.24);
    rod(coral, [0.113 * s, 0.37, 0.302], [0.167 * s, 0.594, 0.372], 0.049);
    orb(ink, 0.167 * s, 0.594, 0.372, 0.094, 0.112, 0.083);
    orb(0xfffefa, 0.167 * s - 0.021, 0.627, 0.446, 0.033);
    orb(blush, 0.204 * s, 0.296, 0.389, 0.067, 0.039, 0.035);
    rod(ink, [0, 0.289, 0.441], [s * 0.064, 0.334, 0.441], 0.019);
  }
}
export function critter(parent, part, kind) {
  if (kind === 'cove') {
    const crab = part(parent, 'trail', button);
    crab.name = 'Button';
    return crab;
  }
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
