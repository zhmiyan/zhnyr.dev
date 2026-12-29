import { Group } from 'three';
const rich = 0xbd5424,
  gold = 0xffb02c,
  butter = 0xffdf8d,
  milk = 0xfff4da;
const sauces = { pink: 0xe52e56, dark: 0x642b1c, gold: 0xf88a0c };
const circle = (n, fn) => {
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    fn(Math.sin(a), Math.cos(a), a, i);
  }
};
const bases = {
  stack({ log, orb }) {
    for (let i = 0; i < 3; i++) {
      const x = i === 1 ? 0.033 : 0,
        y = 0.125 + i * 0.189;
      log(rich, x, y - 0.051, 0, 0.62, 0.101);
      log(butter, x, y, 0, 0.651, 0.11);
      log(0xd97a31, x, y + 0.068, 0, 0.634, 0.06);
      circle(14, (sx, sz, a, j) => {
        if (j % 3 === i) orb(0xf9bd64, x + sx * 0.646, y, sz * 0.646, 0.036, 0.023, 0.036);
      });
    }
  },
  tart({ log, orb }) {
    log(rich, 0, 0.118, 0, 0.614, 0.207);
    log(0xffdb8a, 0, 0.224, 0, 0.653, 0.183);
    log(milk, 0, 0.337, 0, 0.59, 0.071);
    circle(23, (x, z) => orb(0xec9a41, x * 0.63, 0.219, z * 0.63, 0.078, 0.192, 0.081));
    circle(12, (x, z) => orb(milk, x * 0.546, 0.394, z * 0.546, 0.092));
  },
  scoop({ orb, log }) {
    log(0x22888a, 0, 0.068, 0, 0.355, 0.096);
    log(0x8bded7, 0, 0.234, 0, 0.152, 0.35);
    orb(0x51bab8, 0, 0.447, 0, 0.547, 0.271, 0.547);
    log(0x196b79, 0, 0.547, 0, 0.56, 0.092);
    log(milk, 0, 0.603, 0, 0.577, 0.06);
    for (const s of [-1, 1])
      orb(s < 0 ? 0xff93b1 : 0xffda7f, s * 0.235, 0.685, 0.038, 0.341, 0.305, 0.32);
    orb(milk, 0, 0.906, -0.038, 0.329);
  },
};
const finishes = {
  star({ orb, cone }) {
    circle(5, (x, z, a) => cone(0xffc62a, x * 0.158, z * 0.158, 0, 0.117, 0.252, 0.093, -a));
    orb(0xffd542, 0, 0, 0, 0.165, 0.158, 0.094);
    orb(0xfff5b2, -0.039, 0.054, 0.087, 0.045);
  },
  leaf({ orb, rod }) {
    for (const s of [-1, 1]) {
      orb(s > 0 ? 0x40ad4c : 0x76c735, s * 0.117, 0.033, 0, 0.104, 0.224, 0.049, -s * 0.65);
      rod(0xc5f58e, [0, -0.116, 0.049], [s * 0.193, 0.148, 0.048], 0.012);
    }
  },
  bloom({ orb }) {
    circle(7, (x, z, a) => orb(0xff6190, 0.155 * x, 0.155 * z, 0, 0.083, 0.129, 0.061, -a));
    orb(0xffcd46, 0, 0, 0.06, 0.125, 0.119, 0.076);
  },
};
export function pastry(scene, part, [base, sauce, finish]) {
  const dish = new Group();
  scene.add(dish);
  dish.position.set(0, 0.918, 0.74);
  const level = { stack: 0.601, tart: 0.389, scoop: 1.185 }[base] ?? 0.052;
  if (base) part(dish, null, bases[base]).name = 'food:' + base;
  if (sauce) {
    const c = sauces[sauce],
      r = base === 'scoop' ? 0.261 : base === 'tart' ? 0.484 : 0.561;
    part(dish, null, ({ orb, rod }) => {
      orb(c, 0, level, 0, r, 0.063, r);
      if (base !== 'tart' && base)
        circle(8, (x, z, a, i) => {
          const d = r + 0.081,
            drop = base === 'scoop' ? 0.122 : 0.163 + 0.066 * (i % 3);
          rod(c, [x * r * 0.78, level + 0.009, z * r * 0.78], [x * d, level - 0.032, z * d], 0.053);
          orb(c, x * d, level - drop / 2, z * d, 0.065, drop * 0.564, 0.067);
        });
      orb(0xffdec1, -r * 0.53, level + 0.05, 0, 0.047, 0.012, r * 0.219);
    }).name = 'food:' + sauce;
  }
  if (finish) {
    const garnish = part(dish, null, finishes[finish], 0, level + 0.244, -0.045);
    garnish.rotation.x = -0.27;
    garnish.name = 'food:' + finish;
  }
  return dish;
}
