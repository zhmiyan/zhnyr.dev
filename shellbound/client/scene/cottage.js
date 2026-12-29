import { awnings } from '../../content/cafe.js';
import { lighthouse } from './coast.js';

const wall = 0xffe9b6,
  tile = 0xd54827,
  beam = 0x74402c,
  warm = 0xffcb53,
  wood = 0xb77441;
function windowPane(g, x, y, z, r) {
  g.log(beam, x, y, z, r, 0.09, r, 0, Math.PI / 2);
  g.log(warm, x, y, z + 0.04, r * 0.82, 0.06, r * 0.82, 0, Math.PI / 2);
  g.box(beam, x, y, z + 0.08, 0.045, 1.64 * r, 0.04);
  g.box(beam, x, y, z + 0.08, r * 1.64, 0.045, 0.04);
}
export function cottage(deck, part) {
  part(
    deck,
    'shop',
    (g) => {
      const { box, orb, rod, log } = g;
      box(wall, 0, 0.73, 0, 1.95, 1.46, 1.53);
      box(wall, 0, 1.44, 0, 1.36, 1.36, 1.51, Math.PI / 4);
      for (const s of [-1, 1]) {
        box(beam, s * 0.94, 0.7, 0.767, 0.134, 1.45, 0.14);
        box(beam, 0, s * 0.62 + 0.76, 0.76, 2, 0.11, 0.13);
        box(beam, s * 0.578, 1.84, 0, 1.83, 0.18, 1.97, -s * 0.766);
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 7; b++) {
            const n = a * 0.252;
            box(
              [tile, 0xeb5b31, 0xd64527, 0xe1502e][(a * 3 + b * 7) % 4],
              s * (0.14 + n),
              2.456 - n,
              b * 0.3 - 0.9,
              0.44,
              0.13,
              0.325,
              -s * 0.72,
            );
          }
      }
      rod(tile, [0, 2.53, -1], [0, 2.53, 1], 0.113);
      box(beam, -0.4, 2.42, -0.32, 0.34, 0.9, 0.36);
      box(0xc16a47, -0.4, 2.86, -0.32, 0.48, 0.18, 0.48);
      for (let i = 0; i < 3; i++)
        orb(
          0xfff4da,
          -0.47 - i * 0.19,
          3.09 + i * 0.215,
          -0.35,
          0.115 + i * 0.053,
          0.11 + i * 0.04,
          0.14,
        );
      windowPane(g, 0, 1.84, 0.788, 0.313);
      windowPane(g, 0.52, 0.85, 0.79, 0.294);
      box(beam, -0.39, 0.515, 0.814, 0.607, 1.03, 0.088);
      log(beam, -0.39, 1.01, 0.815, 0.306, 0.096, 0.306, 0, Math.PI / 2);
      box(0x318577, -0.39, 0.529, 0.873, 0.484, 1.047, 0.063);
      log(0x318577, -0.39, 1.018, 0.873, 0.239, 0.064, 0.24, 0, Math.PI / 2);
      orb(warm, -0.245, 0.59, 0.922, 0.043);
      box(wood, -0.39, 0.084, 1, 0.78, 0.16, 0.41);
      box(wood, 0.53, 0.473, 0.87, 0.75, 0.15, 0.23);
      for (let j = 0; j < 6; j++)
        orb(j % 2 ? 0xec6273 : 0xffc642, 0.249 + j * 0.119, 0.61, 0.97, 0.084);
    },
    -1.05,
    0,
    -0.34,
  );
}
// Anchors are outside the kitchen beds, the cottage and the crossing path.
const pads = {
  west: [-2.75, 0],
  east: [2.94, 0.04],
  porch: [-1.68, 1.16],
  bank: [1.56, 1.38],
  ridge: [1.6, -1.08],
  sky: [0.28, -1.43],
};
const models = {
  light: lighthouse,
  postbox({ box, log, orb, rod }) {
    const red = 0xe53734,
      trim = 0x233f54;
    log(trim, 0, 0.055, 0, 0.32, 0.11);
    log(beam, 0, 0.38, 0, 0.096, 0.63);
    for (const y of [0.16, 0.59]) log(warm, 0, y, 0, 0.12, 0.064);
    box(trim, 0, 0.7, 0, 0.81, 0.1, 0.57);
    box(red, 0, 0.99, 0, 0.74, 0.5, 0.52);
    log(red, 0, 1.22, 0, 0.37, 0.52, 0.31, 0, Math.PI / 2);
    box(trim, 0, 1.21, 0.267, 0.5, 0.08, 0.04);
    box(warm, 0, 1.27, 0.295, 0.55, 0.046, 0.106);
    box(wall, 0, 0.95, 0.27, 0.34, 0.21, 0.035);
    for (const s of [-1, 1]) rod(tile, [0.17 * s, 1.052, 0.293], [0, 0.935, 0.293], 0.014);
    // Raised signal flag and its brass pivot.
    box(trim, 0.407, 1.31, 0, 0.049, 0.61, 0.062);
    box(warm, 0.503, 1.55, 0, 0.218, 0.157, 0.067);
    orb(warm, 0.394, 1.04, 0, 0.077);
  },
  bench({ box }) {
    box(wood, 0, 0.31, 0, 1, 0.11, 0.43);
    box(wood, 0, 0.6, -0.19, 1, 0.21, 0.08);
    for (const x of [-0.34, 0.34]) box(beam, x, 0.16, 0, 0.1, 0.31, 0.25);
  },
  lamp({ log, orb, cone, rod }) {
    for (const side of [-1, 1]) {
      const x = side * 0.31;
      log(beam, x, 0.55, 0, 0.049, 1.1, 0.049);
      orb(warm, x, 1.18, 0, 0.19, 0.25, 0.19);
      cone(tile, x, 1.44, 0, 0.23, 0.17, 0.23);
    }
    rod(beam, [-0.31, 0.78, 0], [0.31, 0.78, 0], 0.045);
  },
  mill({ log, cone }) {
    log(wall, 0, 0.76, 0, 0.38, 1.52, 0.38);
    cone(tile, 0, 1.85, 0, 0.54, 0.73, 0.54);
  },
  tent({ box, orb }, tint) {
    box(wood, 0, 0.31, 0, 0.93, 0.6, 0.65);
    for (const x of [-0.39, 0.39]) box(beam, x, 0.89, -0.18, 0.062, 1.25, 0.069);
    for (let i = 0; i < 6; i++) {
      const c = i % 2 ? wall : tint,
        x = -0.49 + i * 0.196;
      box(c, x, 1.37, 0, 0.201, 0.1, 0.94, 0, 0.34);
      orb(c, x, 1.18, 0.44, 0.11, 0.12, 0.06);
      orb(i % 2 ? warm : 0x72b87e, x, 0.73, 0.17, 0.1, 0.12, 0.105);
    }
  },
  tower({ log, box, cone }) {
    log(beam, 0, 1.26, 0, 0.15, 2.52, 0.15);
    cone(tile, 0, 2.5, 0, 0.425, 0.55, 0.425);
    for (let j = 0; j < 3; j++) box(warm, 0, 3.08, 0, 0.145, 0.94, 0.14, (j * Math.PI) / 3);
  },
  lily({ log, orb, rock }) {
    log(0x35677a, 0, 0.14, 0, 0.49, 0.24, 0.33);
    log(0x61efe6, 0, 0.27, 0, 0.46, 0.04, 0.31);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      rock(
        i % 2 ? 0x6a94b1 : 0x9bbfc5,
        0.46 * Math.cos(a),
        0.21,
        0.32 * Math.sin(a),
        0.109,
        0.13,
        0.095,
      );
    }
    for (const side of [-1, 1]) orb(0x399b6c, side * 0.22, 0.31, 0.015, 0.21, 0.023, 0.16);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      orb(
        i % 2 ? 0xffa4c7 : 0xffe5fa,
        0.144 * Math.cos(a),
        0.42,
        0.13 * Math.sin(a),
        0.067,
        0.154,
        0.068,
        -0.86,
        0,
        -a,
      );
    }
    orb(warm, 0, 0.46, 0, 0.12);
  },
  balloon({ log, orb, rod }) {
    log(wood, 0, 0.24, 0, 0.24, 0.4, 0.24);
    log(warm, 0, 0.4, 0, 0.26, 0.08, 0.26);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        x = Math.cos(a),
        z = Math.sin(a);
      rod(beam, [x * 0.2, 0.4, z * 0.2], [x * 0.3, 1.21, z * 0.3], 0.018);
      orb(i % 2 ? 0xff6c5e : 0xffce70, x * 0.31, 1.51, z * 0.31, 0.23, 0.61, 0.23);
    }
    orb(tile, 0, 1.54, 0, 0.43, 0.62, 0.43);
    orb(warm, 0, 2.13, 0, 0.108);
  },
};
export function addition(id, spot, deck, part, awning = 'poppy') {
  const [x, z] = pads[spot];
  const tint = awnings[awning].tint;
  const piece = part(
    deck,
    'arrange',
    id === 'tent' ? (g) => models.tent(g, tint) : models[id],
    x,
    0.04,
    z,
  );
  if (id === 'tent') piece.userData.tint = tint;
  piece.name = 'piece:' + id;
  if (spot === 'east' || spot === 'bank') piece.scale.setScalar(0.78);
  if (id !== 'mill') return;
  return part(
    piece,
    'arrange',
    ({ box, orb }) => {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        box(wall, Math.cos(a) * 0.455, Math.sin(a) * 0.455, 0, 0.79, 0.174, 0.076, a);
        box(beam, Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.04, 0.87, 0.045, 0.043, a);
      }
      orb(warm, 0, 0, 0.08, 0.153);
    },
    0,
    1.55,
    0.46,
  );
}
