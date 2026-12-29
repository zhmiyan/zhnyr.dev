// The open front and east wall let the camera see the whole rug and the porthole.
const cream = 0xffecc2,
  gold = 0xffb536,
  beam = 0x733826,
  dark = 0x492235,
  teal = 0x188374;
const panes = {
  meadow: [0x89d2cb, 0x5aa748],
  lake: [0x9bc6e6, 0x2079a1],
  grove: [0xff9361, 0xab542d],
  peak: [0x7978d5, 0x575391],
  hollow: [0x6973b7, 0x188e87],
  cove: [0x64ddec, 0xeead53],
};
function pane({ log, orb, box, cone, rod }, place, night, t) {
  const [sky, land] = panes[place];
  const disk = (c, r, z) => log(c, 0, 0, z, r, 0.124, r, 0, Math.PI / 2);
  disk(t.wood, 1.284, 0);
  disk(gold, 1.174, 0.063);
  const blue = night ? 0x293965 : sky;
  disk(blue, 1.086, 0.127);
  orb(night ? cream : 0xffd455, 0.328, 0.425, 0.219, 0.253, 0.253, 0.036);
  if (night) orb(blue, 0.435, 0.525, 0.248, 0.202, 0.202, 0.052);
  for (let i = 0; i < 7; i++)
    orb(
      cream,
      -0.4 + 0.475 * Math.sin(i * 1.7),
      0.253 + 0.519 * Math.cos(i * 2.45),
      0.197,
      night ? 0.027 : 0.107,
      night ? 0.04 : 0.055,
      0.026,
    );
  orb(land, 0, -0.589, 0.214, 0.83, 0.41, 0.052);
  for (const s of [-1, 1]) {
    if (place === 'peak') {
      cone(0x525480, s * 0.367, -0.164, 0.278, 0.415, 0.986, 0.071);
      cone(cream, s * 0.367, 0.237, 0.281, 0.123, 0.259, 0.077);
    }
    if (place === 'lake' || place === 'cove') {
      for (let j = 0; j < 3; j++)
        box(cream, s * (0.223 + 0.147 * (j % 2)), -0.427 - j * 0.14, 0.277, 0.263, 0.031, 0.03);
      if (s === 1) {
        rod(beam, [0.45, -0.45, 0.32], [0.364, 0.249, 0.32], 0.037);
        orb(place === 'lake' ? cream : 0xe14935, 0.364, 0.17, 0.346, 0.21, 0.095, 0.059);
      }
    }
    if (place === 'meadow' || place === 'grove') {
      for (let j = 0; j < 2; j++) {
        const x = s * (0.272 + 0.346 * j);
        box(beam, x, -0.208, 0.31, 0.074, 0.446, 0.083);
        orb(place === 'meadow' ? teal : 0xffbb47, x, 0.097 - 0.193 * j, 0.335, 0.247, 0.321, 0.055);
      }
    }
    if (place === 'hollow') {
      const x = s * 0.446;
      box(cream, x, -0.136, 0.312, 0.148, 0.518, 0.08);
      orb(0xdb7fc7, x, 0.113, 0.375, 0.356, 0.199, 0.07);
      orb(cream, x - 0.077, 0.174, 0.441, 0.058);
    }
    orb(t.fabric, s * 1.301, 0, 0.122, 0.265, 1.22, 0.156, -s * 0.113);
    orb(gold, s * 1.329, -0.276, 0.223, 0.274, 0.077, 0.156);
  }
  box(t.wood, 0, -1.184, 0.127, 3.416, 0.167, 0.613);
  box(beam, 0, 0, 0.505, 0.062, 2.09, 0.081);
}
function frame({ box, orb, log, rod }, t, night) {
  box(t.wood, 0, -0.247, 0, 8.47, 0.423, 6.892);
  box(beam, 0, -0.463, 0, 8.22, 0.178, 6.64);
  for (let j = 0; j < 13; j++) {
    const z = -3.121 + 0.52 * j;
    box([0xcd8346, 0xe19954, 0xd68b4b][j % 3], 0, -0.057, z, 8.267, 0.097, 0.506);
    box(0xab633b, ((j % 3) - 1) * 1.794, -0.006, z, 0.024, 0.012, 0.51);
  }
  box(t.wall, 0, 2.382, -3.308, 8.4, 4.768, 0.184);
  box(t.wall, -4.156, 2.382, -0.484, 0.184, 4.768, 5.83);
  for (const h of [0.134, 1.255, 4.768]) {
    box(t.wood, 0, h, -3.23, 8.559, 0.173, 0.337);
    box(t.wood, -4.075, h, -0.47, 0.314, 0.173, 5.955);
  }
  for (const x of [-4.04, -1.882, 1.882, 4.033]) box(t.wood, x, 2.415, -3.186, 0.165, 4.842, 0.215);
  box(t.wood, -4.026, 2.374, 2.38, 0.248, 4.818, 0.239);
  for (let i = 0; i < 18; i++) {
    const x = -3.835 + i * 0.448;
    box(i % 2 ? t.wood : beam, x, 0.645, -3.166, 0.424, 1.183, 0.132);
  }
  for (let i = 0; i < 12; i++)
    box(i % 2 ? t.wood : beam, -4, 0.645, -2.843 + i * 0.442, 0.153, 1.19, 0.424);
  // Stitched oval rug with a cream border and scallops.
  for (const [i, c] of [beam, cream, t.rug, cream, t.rug].entries())
    orb(c, 0, 0.014 + i * 0.006, 0.155, 2.236 - i * 0.099, 0.012, 1.591 - i * 0.082);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    orb(cream, 1.997 * Math.cos(a), 0.042, 0.155 + 1.398 * Math.sin(a), 0.045, 0.014, 0.045);
  }
  // Keepsakes above the bookcase. The fire is on the side wall so the shelf never hides it.
  const x = -2.985;
  box(beam, x, 2.132, -2.839, 2.079, 0.225, 1.041);
  box(gold, x, 2.217, -2.303, 1.946, 0.047, 0.038);
  // Botanical print on the opposite side and a brass clock.
  box(beam, 2.975, 2.613, -3.111, 1.364, 1.534, 0.274);
  box(cream, 2.975, 2.613, -2.941, 1.211, 1.383, 0.083);
  rod(teal, [2.825, 2.07, -2.868], [3.093, 2.967, -2.868], 0.036);
  orb(teal, 3.13, 2.444, -2.858, 0.127, 0.252, 0.065, -0.888);
  orb(teal, 2.755, 2.583, -2.858, 0.122, 0.244, 0.063, 0.798);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    orb(
      t.accent,
      3.077 + 0.19 * Math.cos(a),
      2.946 + 0.19 * Math.sin(a),
      -2.856,
      0.13,
      0.13,
      0.058,
    );
  }
  orb(gold, 3.072, 2.955, -2.791, 0.144);
  log(t.wood, -3.918, 2.791, 0.494, 0.66, 0.152, 0.66, Math.PI / 2);
  log(cream, -3.818, 2.791, 0.494, 0.543, 0.083, 0.543, Math.PI / 2);
  rod(dark, [-3.762, 2.791, 0.494], [-3.762, 3.103, 0.669], 0.038);
  rod(dark, [-3.762, 2.791, 0.494], [-3.762, 2.688, 0.813], 0.042);
  function strand(n, point) {
    let last;
    for (let i = 0; i <= n; i++) {
      const v = point(i);
      if (last) rod(beam, last, v, 0.023);
      const [x, y, z] = v;
      orb(beam, x, y - 0.072, z, 0.067, 0.09, 0.067);
      orb(night ? (i % 3 ? 0xffea91 : 0xff9b42) : cream, x, y - 0.161, z, 0.107, 0.143, 0.107);
      last = v;
    }
  }
  strand(18, (i) => [
    -3.852 + i * 0.428,
    4.71 - 0.528 * Math.abs(Math.sin((i * Math.PI) / 9)),
    -2.856,
  ]);
  strand(10, (i) => [-3.813, 4.681 - 0.642 * Math.sin((i * Math.PI) / 10), -2.71 + i * 0.48]);
}
function hearth({ box, orb }) {
  const x = 0;
  box(0xb35036, x, 1.122, 0, 1.73, 2.245, 0.58);
  box(dark, x, 0.867, 0.331, 1.217, 1.442, 0.119);
  for (let j = 0; j < 5; j++)
    for (const s of [-1, 1])
      box(
        j % 2 ? 0xd37140 : 0xbc5437,
        x + s * 0.782,
        0.246 + j * 0.411,
        0.372,
        0.372,
        0.389,
        0.261,
      );
  for (let i = 0; i < 4; i++)
    box(0xdd7848, x + (i - 1.5) * 0.452, 1.856, 0.372, 0.43, 0.436, 0.263);
  box(beam, x, 2.152, 0.098, 2.042, 0.21, 0.794);
  for (let j = -1; j <= 1; j++) {
    orb(0xff722b, x + j * 0.274, 0.796, 0.455, 0.203, 0.591 - Math.abs(j) * 0.15, 0.127, -0.176);
    orb(0xffda4d, x + j * 0.241, 0.666, 0.582, 0.172, 0.333, 0.115, 0.131);
  }
}
function toy({ orb, cone }, id) {
  const c = { bunny: 0xffb16f, pot: 0xd39361, berry: 0xf285a6 }[id];
  orb(c, 0, 0.185, 0, 0.179, 0.204, 0.18);
  orb(c, 0, 0.445, 0, 0.245, 0.228, 0.196);
  for (const s of [-1, 1]) {
    if (id === 'berry') cone(c, s * 0.156, 0.671, 0, 0.105, 0.216);
    else orb(c, s * 0.14, 0.636, 0, 0.094, id === 'bunny' ? 0.236 : 0.096, 0.087, -s * 0.255);
    orb(dark, s * 0.093, 0.478, 0.181, 0.032, 0.041, 0.027);
    orb(cream, s * 0.138, 0.116, 0.131, 0.075);
  }
  orb(cream, 0, 0.384, 0.192, 0.091, 0.057, 0.034);
  orb(dark, 0, 0.403, 0.22, 0.035, 0.022, 0.018);
}
export function parlor(parent, part, { theme, night, gifts, place }, t) {
  const oven = part(parent, null, hearth, -3.674, 0.02, -0.229);
  oven.rotation.y = 1.041;
  oven.name = 'hearth';
  part(parent, null, (g) => frame(g, t, night)).name = 'theme:' + theme;
  part(parent, null, (g) => pane(g, place, night, t), 0, 2.777, -3.081).name = 'window:' + place;
  gifts.forEach((id, i) => {
    const gift = part(parent, null, (g) => toy(g, id), -2.983 + (i - 1) * 0.618, 2.258, -2.53);
    gift.rotation.y = 0.31;
    gift.name = 'gift:' + id;
  });
}
