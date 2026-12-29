import { animals, hulls } from '../../content/reef.js';
const gold = 0xffb638,
  ivory = 0xfff6d4,
  pink = 0xff8391,
  ink = 0x15223c,
  glass = 0x9ceafb;
const sides = [-1, 1];
function smile({ orb, rod }, x, y, z, r) {
  for (const s of sides) {
    orb(ink, x + s * r * 0.426, y, z, r * 0.143, r * 0.182, r * 0.12);
    orb(0xffffff, x + s * r * 0.426 - r * 0.026, y + r * 0.069, z + r * 0.114, r * 0.048);
    orb(pink, x + s * r * 0.661, y - r * 0.217, z - 0.031, r * 0.155, r * 0.081, 0.022);
    rod(
      ink,
      [x, y - r * 0.266, z + 0.032],
      [x + s * r * 0.142, y - r * 0.185, z + 0.031],
      r * 0.029,
    );
  }
}
function spotted(g, c, a) {
  const { orb, cone } = g;
  orb(c, 0.055, 0, 0, 0.345, 0.223, 0.245);
  orb(ivory, 0.077, -0.083, 0.088, 0.306, 0.133, 0.174);
  cone(c, -0.058, 0.253, 0, 0.14, 0.313, 0.065, 0.37);
  orb(c, -0.091, -0.093, 0.236, 0.156, 0.066, 0.054, 0.47);
  for (const s of sides) {
    orb(c, -0.329, 0.099 * s, 0, 0.071, 0.163, 0.064, s * 0.66);
    orb(a, -0.336, 0.144 * s, 0.052, 0.03, 0.071, 0.038, s * 0.66);
  }
  for (let i = 0; i < 8; i++)
    orb(
      a,
      -0.166 + 0.067 * (i % 4),
      0.061 + 0.071 * Math.floor(i / 4),
      0.154 + 0.019 * (i % 4) - 0.043 * Math.floor(i / 4),
      0.023,
    );
  orb(ink, 0.224, 0.029, 0.232, 0.049, 0.059, 0.036);
  orb(ivory, 0.205, 0.052, 0.26, 0.014);
  orb(pink, 0.212, -0.061, 0.25, 0.053, 0.022, 0.013);
  g.rod(ink, [0.327, -0.041, 0.16], [0.378, -0.018, 0.129], 0.009);
}
function frills(g, c, a, jelly) {
  const { orb, rod } = g;
  const n = jelly ? 5 : 8;
  for (let k = 0; k < n; k++) {
    const x = jelly ? (k - 2) * 0.114 : 0.281 * Math.sin((k * Math.PI) / 4),
      z = jelly ? 0 : 0.198 * Math.cos((k * Math.PI) / 4);
    let prev = [x, -0.033, z];
    for (let i = 1; i <= 5; i++) {
      const end = jelly
        ? [x + Math.cos(i * 1.3 + k) * 0.052, -0.048 - i * (k % 2 ? 0.061 : 0.076), z]
        : [x * (0.81 + 0.104 * i), -0.092 - 0.145 * Math.sin(i * 0.51), z * (1 + 0.083 * i)];
      rod(i === 5 ? a : c, prev, end, jelly ? 0.019 : 0.046);
      prev = end;
    }
    orb(a, ...prev, jelly ? 0.033 : 0.047);
  }
  orb(c, 0, 0.105, 0, 0.338, jelly ? 0.235 : 0.273, 0.272);
  if (jelly) {
    for (let i = -2; i <= 2; i++) orb(a, i * 0.134, -0.034, 0.038, 0.103, 0.107, 0.157);
  } else {
    for (const s of sides) orb(a, s * 0.276, 0.252, 0, 0.083, 0.132, 0.04, -s * 0.73);
  }
  orb(ivory, -0.146, 0.272, 0.146, 0.044, 0.028, 0.031);
  smile(g, 0, 0.125, 0.249, 0.269);
}
export function swimmer(parent, part, key) {
  const { form, color: c, trim: a } = animals[key];
  const fish = part(parent, null, (g) => {
    const { orb, cone, rod } = g;
    if (form === 'shark') return spotted(g, c, a);
    if (form === 'octo' || form === 'jelly') return frills(g, c, a, form === 'jelly');
    if (form === 'turtle') {
      orb(c, 0, 0, 0, 0.271, 0.298, 0.169);
      orb(a, 0, -0.004, 0.125, 0.208, 0.233, 0.058);
      orb(c, 0, -0.032, 0.165, 0.164, 0.151, 0.046);
      for (const s of sides) {
        orb(c, s * 0.277, 0.036, 0, 0.092, 0.196, 0.057, -s * 0.814);
        orb(c, s * 0.147, -0.249, 0.021, 0.056, 0.14, 0.044, s * 0.452);
        orb(a, s * 0.09, -0.09, 0.208, 0.035);
      }
      orb(a, 0, 0.195, 0.169, 0.236, 0.199, 0.188);
      smile(g, 0, 0.205, 0.342, 0.209);
    } else if (form === 'ray') {
      rod(a, [0, 0.031, 0], [-0.126, -0.4, -0.131], 0.019);
      orb(c, 0, 0.04, 0, 0.25, 0.253, 0.112);
      for (const s of sides) {
        cone(c, s * 0.297, 0.064, 0, 0.182, 0.356, 0.096, -s * 1.314);
        orb(a, s * 0.266, 0.099, 0.076, 0.047);
        orb(a, s * 0.192, 0.183, 0.077, 0.026);
      }
      orb(ivory, 0, -0.009, 0.076, 0.209, 0.185, 0.057);
      smile(g, 0, 0.045, 0.133, 0.219);
    } else {
      for (let i = 0; i < 14; i++) {
        const b = (i * Math.PI) / 7;
        cone(a, -Math.sin(b) * 0.326, Math.cos(b) * 0.326, 0, 0.068, 0.14, 0.069, b);
      }
      orb(c, 0, 0, 0, 0.313, 0.32, 0.312);
      orb(a, 0, -0.121, 0.184, 0.251, 0.176, 0.116);
      for (const s of sides) orb(c, s * 0.328, -0.051, 0.076, 0.104, 0.048, 0.068, -s * 0.414);
      smile(g, 0, 0.04, 0.292, 0.265);
      orb(ivory, -0.092, 0.215, 0.224, 0.035);
    }
  });
  fish.name = 'friend:' + key;
  return fish;
}
function pilot(sub, part, guest, pair) {
  const fur = guest ? 0xd4adfc : ivory;
  const node = part(sub, null, (g) => {
    const { orb, cone } = g;
    orb(fur, 0, 0, 0, 0.192, 0.157, 0.141);
    for (const s of sides) {
      cone(fur, s * 0.123, 0.135, 0, 0.091, 0.208, 0.062, -s * 0.27);
      cone(pink, s * 0.116, 0.151, 0.049, 0.043, 0.099, 0.026, -s * 0.27);
      orb(fur, s * 0.088, -0.126, 0.146, 0.052, 0.045, 0.04);
    }
    smile(g, 0, 0.016, 0.132, 0.154);
  });
  node.scale.setScalar(pair ? 0.599 : 0.931);
  node.position.set(0.045 + (pair ? (guest ? 0.102 : -0.102) : 0), 0.026, 0.226);
  node.name = guest ? 'co-pilot' : 'captain';
}
export function submarine(parent, part, hull, pair) {
  const c = hulls[hull].color;
  const sub = part(parent, null, ({ orb, rod, box, log }) => {
    orb(c, 0, 0, 0, 0.432, 0.308, 0.256);
    box(ink, -0.396, 0, 0, 0.21, 0.09, 0.073);
    for (const s of sides) {
      orb(0xf97940, -0.473, s * 0.115, 0, 0.054, 0.12, 0.069, -s * 0.333);
      rod(c, [s * 0.101, 0.215, 0], [s * 0.161, 0.418, 0], 0.024);
      orb(gold, s * 0.161, 0.418, 0, 0.054);
      orb(ink, s * 0.209, -0.274, 0, 0.124, 0.046, 0.098);
    }
    orb(ivory, 0.39, 0.017, 0.089, 0.062, 0.077, 0.049);
    for (const [col, r, z] of [
      [0x864527, 0.275, 0.179],
      [gold, 0.247, 0.21],
      [0x245d72, 0.221, 0.226],
    ])
      log(col, 0.045, 0.026, z, r, 0.029, r, 0, Math.PI / 2);
    orb(glass, 0.21, 0.169, 0.26, 0.029);
    orb(0xff8352, -0.303, 0.001, 0.201, 0.097, 0.183, 0.066);
    orb(gold, -0.303, 0.011, 0.263, 0.056);
  });
  sub.name = 'sub';
  pilot(sub, part, false, pair);
  if (pair) pilot(sub, part, true, pair);
  return sub;
}
