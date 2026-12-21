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
export function addition(id, deck, part) {
  let wheel;
  if (id === 'mill')
    wheel = part(
      deck,
      'shop',
      ({ box, orb }) => {
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          box(wall, Math.cos(a) * 0.455, Math.sin(a) * 0.455, 0, 0.79, 0.174, 0.076, a);
          box(beam, Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.04, 0.87, 0.045, 0.043, a);
        }
        orb(warm, 0, 0, 0.08, 0.153);
      },
      1.52,
      1.55,
      -0.65,
    );
  part(deck, 'shop', (g) => {
    const { box, orb, cone, log } = g;
    if (id === 'mill') {
      log(wall, 1.52, 0.76, -1.11, 0.387, 1.52, 0.387);
      cone(tile, 1.52, 1.85, -1.11, 0.548, 0.73, 0.548);
    }
    if (id === 'lamp')
      for (const side of [-1, 1]) {
        log(beam, side * 2.54, 0.789, 0.942, 0.052, 1.58, 0.052);
        orb(warm, side * 2.54, 1.51, 0.942, 0.196, 0.254, 0.196);
        cone(tile, side * 2.54, 1.762, 0.942, 0.247, 0.18, 0.247);
      }
    if (id === 'bench') {
      box(wood, -1.43, 0.314, 1.06, 1, 0.112, 0.432);
      box(wood, -1.43, 0.6, 0.874, 1, 0.214, 0.077);
      for (const x of [-1.78, -1.1]) box(beam, x, 0.157, 1.06, 0.1, 0.314, 0.25);
    }
    if (id === 'tent') {
      box(wood, -2.675, 0.32, 0, 0.93, 0.6, 0.685);
      for (const x of [-3.065, -2.28]) box(beam, x, 0.89, -0.18, 0.062, 1.25, 0.069);
      for (let i = 0; i < 6; i++) {
        const c = i % 2 ? wall : tile,
          x = -3.165 + i * 0.198;
        box(c, x, 1.37, 0, 0.202, 0.1, 1.02, 0, 0.34);
        orb(c, x, 1.155, 0.5, 0.112, 0.123, 0.062);
        orb(i % 2 ? warm : 0x72b87e, x, 0.73, 0.17, 0.1, 0.12, 0.105);
      }
    }
    if (id === 'tower') {
      log(beam, 0.237, 1.26, -1.52, 0.15, 2.52, 0.15);
      cone(tile, 0.237, 2.5, -1.52, 0.425, 0.55, 0.425);
      for (let j = 0; j < 3; j++)
        box(warm, 0.237, 3.08, -1.52, 0.145, 0.94, 0.14, (j * Math.PI) / 3);
    }
  });
  return wheel;
}
