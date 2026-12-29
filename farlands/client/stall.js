import { Shapes } from './shapes.js';

const oak = '#78422b',
  pine = '#1c665b',
  cherry = '#c34934',
  linen = '#fff0c8',
  wood = '#c77f43',
  brass = '#ffbe54',
  iron = '#40303b',
  cream = '#fff1d5',
  fur = '#de7836';
const sides = [-1, 1];
const box = (b, t, x, y, z, w, h, d) => b.add('box', t, x, y, z, w, h, d);

// Nell is a ginger cat who keeps her ledgers under the scale. Only the head
// turns; the counter, fruit, sign, scale and cloth all share one static mesh.
export function exchangeStall(b, lit, lantern) {
  box(b, oak, 0, -0.125, 0, 3.48, 0.53, 1.91);
  for (let i = -4; i <= 4; i++) box(b, wood, i * 0.38, 0.15, 0, 0.369, 0.065, 1.92);
  box(b, pine, 0, 0.53, 0.58, 3.27, 0.76, 0.57);
  for (let i = -5; i <= 5; i++)
    box(b, i % 2 ? '#368374' : '#2b766d', i * 0.293, 0.56, 0.88, 0.276, 0.65, 0.056);
  for (const y of [0.24, 0.87]) box(b, oak, 0, y, 0.935, 3.37, 0.096, 0.068);
  box(b, wood, 0, 0.935, 0.56, 3.5, 0.118, 0.81);
  box(b, brass, 0, 0.945, 0.983, 3.45, 0.042, 0.029);
  for (const side of sides) {
    for (const z of [-0.77, 0.74]) {
      const x = 1.57 * side;
      box(b, oak, x, 1.47, z, 0.12, 2.91, 0.12);
      for (const y of [0.32, 1.22, 2.16]) box(b, brass, x, y, z, 0.166, 0.079, 0.166);
      b.add('box', wood, x - side * 0.244, 2.319, z, 0.071, 0.748, 0.085, 0, 0, -side * 0.74);
    }
    lantern(b, lit, side * 1.568, 1.796, 1.016);
    box(b, iron, side * 1.568, 2.235, 1.016, 0.029, 0.444, 0.029);
    for (const j of [-1, 0, 1])
      box(b, oak, side * 1.552, 0.68 + j * 0.235, -0.039, 0.105, 0.188, 1.45);
  }
  // Striped sloping canvas with scalloped edges and a leaf-shaped finial.
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.414,
      c = i % 2 ? linen : cherry;
    for (const side of sides) {
      b.add('box', c, x, 2.812, side * 0.564, 0.414, 0.082, 1.267, side * 0.394);
      box(b, c, x, 2.481, side * 1.139, 0.412, 0.178, 0.07);
      b.add('oval', c, x, 2.403, side * 1.139, 0.209, 0.118, 0.039);
    }
  }
  box(b, oak, 0, 3.057, 0, 3.83, 0.102, 0.11);
  for (const k of sides) b.add('bud', brass, k * 1.922, 3.06, 0, 0.107);
  b.add('pole', oak, 0, 3.23, 0, 0.031, 0.414, 0.031).add(
    'oval',
    '#69a244',
    0.15,
    3.36,
    0,
    0.205,
    0.084,
    0.037,
    0,
    0,
    0.421,
  );
  // Till and a pair of counterweights; the little vault has a brass dial.
  box(b, iron, -1.036, 1.16, 0.61, 0.682, 0.351, 0.526);
  box(b, pine, -1.036, 1.17, 0.885, 0.616, 0.292, 0.034);
  b.add('disc', brass, -1.036, 1.17, 0.932, 0.115, 0.06, 0.115, 1.57).add(
    'disc',
    oak,
    -1.036,
    1.17,
    0.971,
    0.065,
    0.042,
    0.065,
    1.57,
  );
  box(b, brass, -1.03, 1.623, 0.562, 0.056, 0.625, 0.056);
  b.add('box', brass, -1.03, 1.846, 0.562, 0.783, 0.04, 0.046, 0, 0, -0.081);
  b.add('bud', brass, -1.03, 1.94, 0.562, 0.086);
  for (const k of sides) {
    const x = -1.03 + 0.317 * k,
      y = 1.54 - k * 0.028;
    for (const side of sides)
      b.add(
        'box',
        iron,
        x + 0.068 * side,
        y + 0.154,
        0.562,
        0.013,
        0.314,
        0.015,
        0,
        0,
        0.42 * side,
      );
    b.add('skirt', brass, x, y, 0.562, 0.164, 0.072, 0.164, Math.PI);
  }
  // Produce tray, Loaves, a half-open order book and some copper.
  box(b, oak, 1.062, 1.069, 0.61, 0.765, 0.157, 0.569);
  for (let j = 0; j < 6; j++)
    b.add(
      'bud',
      j % 2 ? '#fdc046' : '#ef5143',
      0.829 + (j % 3) * 0.209,
      1.193,
      0.485 + Math.floor(j / 3) * 0.231,
      0.132,
    );
  for (let i = 0; i < 4; i++) {
    box(b, oak, 0, 0.512 + i * 0.499, -0.73, 3.18, 0.08, 0.39);
    for (let j = 0; j < 5; j++) {
      const x = -1.25 + j * 0.605;
      if (i % 2)
        b.add('oval', '#edac58', x, 0.673 + i * 0.499, -0.696, 0.257, 0.128, 0.16, 0, 0.18, 0);
      else
        b.add(
          'pole',
          j % 2 ? '#ac3d40' : '#83516a',
          x,
          0.687 + i * 0.499,
          -0.69,
          0.143,
          0.24,
          0.143,
        ).add('disc', linen, x, 0.826 + i * 0.499, -0.69, 0.152, 0.056, 0.152);
    }
  }
  for (const k of sides)
    b.add('box', cream, k * 0.135, 1.039, 0.776, 0.274, 0.057, 0.352, 0, 0, 0.14 * k);
  for (let i = 0; i < 4; i++)
    b.add('disc', i % 2 ? brass : '#bd642b', 0.401, 1.012 + i * 0.033, 0.814, 0.073, 0.034, 0.073);
  // A stamped wheat sheaf on the front.
  b.add('disc', brass, 0, 0.552, 0.974, 0.29, 0.05, 0.29, 1.57).add(
    'disc',
    pine,
    0,
    0.552,
    1.009,
    0.247,
    0.033,
    0.247,
    1.57,
  );
  box(b, brass, 0, 0.532, 1.04, 0.024, 0.365, 0.022);
  for (let i = 0; i < 3; i++)
    for (const k of sides)
      b.add('bud', brass, k * 0.065, 0.47 + i * 0.091, 1.043, 0.046, 0.085, 0.024, 0, 0, -k * 0.61);
  // Clerk's jacket and paws.
  b.add('skirt', pine, 0, 0.907, -0.029, 0.41, 0.945, 0.306).add(
    'disc',
    linen,
    0,
    1.331,
    -0.035,
    0.279,
    0.099,
    0.243,
  );
  for (const k of sides)
    b.add('oval', pine, k * 0.367, 1.18, 0.149, 0.138, 0.254, 0.135, 0.87).add(
      'oval',
      cream,
      k * 0.344,
      1.072,
      0.377,
      0.117,
      0.097,
      0.151,
    );
  b.add('bud', brass, 0, 1.283, 0.232, 0.085);
  const h = new Shapes();
  h.add('oval', fur, 0, 0, 0, 0.447, 0.367, 0.364).add(
    'oval',
    cream,
    0,
    -0.11,
    0.21,
    0.368,
    0.224,
    0.191,
  );
  for (const k of sides) {
    h.add('cone', fur, k * 0.291, 0.283, -0.011, 0.183, 0.423, 0.131, 0, 0, -0.31 * k)
      .add('cone', '#f19883', k * 0.294, 0.289, 0.07, 0.113, 0.29, 0.068, 0, 0, -0.31 * k)
      .add('oval', iron, k * 0.166, 0.026, 0.341, 0.053, 0.073, 0.033)
      .add('bud', linen, k * 0.166 + 0.015, 0.056, 0.373, 0.017)
      .add('oval', '#ff9773', k * 0.238, -0.064, 0.344, 0.051, 0.027, 0.014);
    for (let i = 0; i < 2; i++)
      h.add(
        'box',
        oak,
        k * 0.316,
        -0.091 - i * 0.058,
        0.33,
        0.21,
        0.011,
        0.012,
        0,
        0,
        k * (0.14 - i * 0.31),
      );
  }
  h.add('bud', '#8b4a40', 0, -0.05, 0.397, 0.042, 0.032, 0.023)
    .add('oval', pine, -0.061, 0.308, -0.006, 0.301, 0.124, 0.263, 0, 0, 0.144)
    .add('bud', brass, -0.098, 0.443, 0, 0.057);
  const head = h.mesh();
  head.position.set(0, 1.69, -0.02);
  return head;
}
