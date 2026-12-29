import { islands } from '../../content/sky.js';
const gold = 0xffba28,
  white = 0xfffbea,
  ink = 0x2a1c34;
function face({ orb, rod }, s) {
  orb(ink, s * 0.198, 0.374, 0.338, 0.077, 0.094, 0.056);
  orb(white, s * 0.19 - 0.021, 0.407, 0.387, 0.025);
  orb(0xff9594, s * 0.288, 0.292, 0.312, 0.056, 0.026, 0.035);
  orb(ink, s * 0.073, 0.265, 0.55, 0.014, 0.013, 0.023);
  rod(ink, [0, 0.205, 0.545], [s * 0.046, 0.219, 0.535], 0.01);
}
function horns({ cone, orb, rod }, v, s) {
  const c = v.gem,
    a = v.trim,
    x = s * 0.255;
  if (v.form === 'fin') {
    for (let j = 0; j < 3; j++)
      orb(
        j % 2 ? c : a,
        x + s * 0.143,
        0.5 - j * 0.092,
        -0.071,
        0.103,
        0.22,
        0.066,
        -s * (0.62 + j * 0.35),
      );
  } else if (v.form === 'petal') {
    for (let j = 0; j < 5; j++) {
      const t = j * Math.PI * 0.4;
      orb(a, x + 0.099 * Math.cos(t), 0.661 + 0.098 * Math.sin(t), 0.094, 0.077, 0.089, 0.079);
    }
    orb(gold, x, 0.662, 0.146, 0.065);
  } else if (v.form === 'moon') {
    orb(c, x, 0.669, 0, 0.104, 0.263, 0.102, -s * 0.34);
    orb(a, s * 0.29, 0.719, 0.054, 0.073, 0.142, 0.082, -s * 0.42);
    rod(a, [x, 0.725, 0], [s * 0.38, 0.969, 0], 0.019);
    orb(gold, s * 0.387, 0.982, 0, 0.049);
  } else if (v.form === 'leaf') {
    orb(0x3e9f50, s * 0.205, 0.677, 0.006, 0.124, 0.248, 0.066, -s * 0.5);
    rod(0xb3ec78, [s * 0.138, 0.573, 0.07], [s * 0.279, 0.813, 0.061], 0.016);
  } else {
    const icy = v.form === 'ice';
    cone(icy ? a : 0xf7952c, x, 0.668, 0, 0.111, 0.379, 0.112, -s * 0.29);
    cone(icy ? 0x63ccec : gold, s * 0.304, 0.821, -0.011, 0.07, 0.225, 0.072, -s * 0.32);
    if (icy) cone(a, s * 0.408, 0.555, -0.062, 0.063, 0.289, 0.071, -s * 0.888);
  }
}
export function hatchlingDragon(parent, part, key, rank = 0) {
  const v = islands[key],
    c = v.gem,
    a = v.trim;
  const root = part(parent, 'roost', (g) => {
    const { orb, cone, rod, log } = g;
    orb(c, 0, -0.053, 0, 0.328, 0.409, 0.294);
    orb(a, 0, -0.081, 0.124, 0.283, 0.33, 0.211);
    let prev = [0.18, -0.243, -0.038];
    for (let i = 0; i < 12; i++) {
      const x = 0.18 + 0.087 * i,
        z = -0.021 - 0.038 * i,
        y = -0.243 - 0.167 * Math.sin(i * 0.39);
      rod(c, prev, [x, y, z], 0.114 - 0.006 * i);
      orb(c, x, y, z, 0.139 - 0.0085 * i);
      if (i % 3 === 0) cone(a, x, y + 0.127, z, 0.065, 0.157, 0.06, -0.42);
      prev = [x, y, z];
    }
    orb(v.form === 'flame' ? gold : a, 1.194, -0.073, -0.48, 0.086, 0.188, 0.071, -0.74);
    orb(c, 0, 0.36, 0.05, 0.431, 0.358, 0.371);
    orb(a, 0, 0.238, 0.359, 0.215, 0.135, 0.194);
    for (const s of [-1, 1]) {
      face(g, s);
      horns(g, v, s);
      orb(c, s * 0.275, -0.054, 0.192, 0.096, 0.177, 0.095, -s * 0.57);
      orb(a, s * 0.251, -0.369, 0.085, 0.164, 0.116, 0.151);
      for (let j = -1; j < 2; j++)
        orb(white, s * 0.252 + j * 0.059, -0.38, 0.217, 0.026, 0.035, 0.023);
      orb(a, s * 0.355, 0.535, 0.095, 0.056, 0.032, 0.05);
    }
    if (rank >= 1) {
      log(0xd94131, 0, 0.078, 0.015, 0.328, 0.105, 0.324);
      orb(gold, 0, 0.072, 0.343, 0.063);
    }
    if (rank >= 2) {
      for (const s of [-1, 1]) {
        orb(0xffee87, s * 0.603, 0.66, 0.13, 0.018, 0.103, 0.024);
        orb(white, s * 0.603, 0.66, 0.13, 0.074, 0.018, 0.023);
      }
    }
    if (rank >= 3) {
      log(gold, 0, 0.76, 0.15, 0.137, 0.082);
      for (const j of [-1, 0, 1]) {
        cone(gold, j * 0.095, 0.84, 0.193, 0.063, 0.151, 0.069, -j * 0.31);
        orb(white, j * 0.117, 0.918, 0.193, 0.023);
      }
      orb(0xf44c5a, 0, 0.78, 0.277, 0.046);
    }
  });
  root.name = 'dragon:' + key;
  root.userData.rank = rank;
  const wing = [-1, 1].map((s) =>
    part(
      root,
      'roost',
      ({ orb, rod }) => {
        const edge = v.form === 'leaf' ? 0x5dae52 : c;
        rod(edge, [0, 0, 0], [s * 0.227, 0.36, 0.015], 0.051);
        rod(edge, [s * 0.227, 0.36, 0.015], [s * 0.6, 0.455, 0.039], 0.042);
        for (let j = 0; j < 4; j++) {
          const x = 0.16 + j * 0.109;
          orb(a, x * s, 0.077 + 0.054 * j, 0, 0.114, 0.278, 0.052, -s * 0.5);
          orb(edge, x * s, 0.158 + 0.057 * j, 0.03, 0.102, 0.168, 0.048, -s * 0.5);
        }
      },
      s * 0.26,
      -0.033,
      -0.116,
    ),
  );
  return {
    root,
    flap(t) {
      wing.forEach((w, i) => {
        w.rotation.y = (i ? 1 : -1) * (0.22 + 0.461 * Math.sin(t * 5));
        w.rotation.z = (i ? 1 : -1) * 0.17 * Math.sin(t * 5);
      });
    },
  };
}
export function alongside(deck, part, kit) {
  if (!kit?.dragon) return;
  const { root, flap } = hatchlingDragon(deck, part, kit.dragon, kit.rank);
  root.scale.setScalar(0.76);
  return (t) => {
    root.position.set(
      -1.94 + 0.28 * Math.sin(t * 1.19),
      1.46 + 0.167 * Math.sin(t * 2.35),
      1.02 + 0.247 * Math.cos(t),
    );
    root.rotation.set(-0.14, 0.21 + 0.22 * Math.sin(t * 1.1), 0.059 * Math.sin(t * 3));
    flap(t);
  };
}
// Morrow swims through the archipelago after the last beacon is restored.
export function whale(parent, part) {
  const blue = 0x2091bd,
    light = 0x85f5e6;
  const root = part(parent, null, ({ orb, rod, cone }) => {
    orb(blue, -0.15, 0, 0, 1.31, 0.735, 0.797);
    orb(light, -0.283, -0.209, 0.035, 1.122, 0.586, 0.788);
    orb(blue, -0.206, 0.112, 0, 1.287, 0.657, 0.833);
    for (let i = 0; i < 11; i++) {
      const r = 0.552 - i * 0.039;
      orb(blue, 0.628 + i * 0.119, 0.064 + i * i * 0.004, 0, r, r * 0.85, r);
    }
    for (const s of [-1, 1]) {
      orb(blue, 1.94, 0.557, s * 0.311, 0.444, 0.124, 0.311, s * 0.15, 0.057, s * 0.71);
      orb(gold, 2.115, 0.621, 0.474 * s, 0.104, 0.049, 0.114);
      orb(blue, 0.022, -0.217, 0.88 * s, 0.481, 0.127, 0.326, 0.313, 0.264, s * 0.574);
      orb(ink, -0.883, 0.023, s * 0.697, 0.119, 0.134, 0.079);
      orb(white, -0.927, 0.086, s * 0.753, 0.034);
      orb(0xf4938c, -0.718, -0.101, s * 0.737, 0.116, 0.064, 0.061);
      for (let i = 0; i < 7; i++)
        orb(
          i % 2 ? light : white,
          -0.403 + i * 0.189,
          0.217 + 0.05 * Math.cos(i * 1.2),
          s * (0.793 - 0.006 * i * i),
          0.04,
        );
      rod(white, [-0.439, 0.717, 0], [-0.315, 0.994, s * 0.139], 0.041);
      orb(white, -0.315, 1.024, s * 0.153, 0.075);
    }
    for (let i = 0; i < 5; i++)
      cone(gold, 0.31 + i * 0.211, 0.693 - i * 0.052, 0, 0.123, 0.247, 0.105, -0.44);
  });
  root.name = 'morrow';
  return root;
}
