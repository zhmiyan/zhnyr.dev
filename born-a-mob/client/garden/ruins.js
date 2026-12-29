import { Batch, TAU, circle, random } from './kit.js';

export const gate = { y: 2, z: -12.21, pitch: 1.09 };

function pier(wall, x, z, height, yaw, rand) {
  wall.place(x, 0, z, yaw, () => {
    wall.block(0, 0, 0, 1.36, 0.32, 1.32, 'grout', 0.08);
    wall.block(0, 0.3, 0, 1.21, 0.26, 1.21, 'cap');
    const courses = Math.round((height - 1) / 0.58);
    const h = (height - 1) / courses;
    for (let i = 0; i < courses; i++) {
      wall.block(0, 0.55 + i * h, 0, 1.01, h + 0.01, 1.03, 'stone', 0.065, 0.85 + rand() * 0.18, rand() * 0.09);
    }
    wall.block(0, height - 0.45, 0, 1.16, 0.15, 1.19, 'brass', 0.035);
    wall.block(0, height - 0.31, 0, 1.33, 0.31, 1.3, 'cap', 0.095);
    wall.place(0, height - 0.74, 0.52, 0, () => {
      wall.block(0, 0, 0, 0.41, 0.072, 0.41, 'gilt', 0.028, 1, TAU / 8);
      wall.block(0, 0.067, 0, 0.32, 0.07, 0.32, 'grout', 0.02, 1, TAU / 8);
      wall.puff(0, 0.13, 0, 0.109, 0.063, 0.17, 'rune', 1.4, 0, 4);
    }, Math.PI / 2);
    // An asymmetrical moss cap runs down one corner in overlapping scales.
    const side = rand() < 0.5 ? 1 : -1;
    wall.puff(side * 0.29, height, 0.2, 0.46, 0.15, 0.53, 'moss', 1.05);
    for (let i = 0; i < 6; i++) {
      const u = 0.17 - i * 0.014;
      wall.puff(side * (i % 2 ? 0.52 : 0.39), height - i * 0.157, i < 2 ? 0.58 : 0.52,
        u, 1.37 * u, u, i % 2 ? 'ivy' : 'moss', 0.85, i);
    }
  });
}

function arch(wall, rand) {
  const { y, z, pitch } = gate;
  wall.block(0, 0.02, z + 0.53, 4.32, 0.19, 1.64, 'stone');
  wall.block(0, 0.21, z + 0.39, 3.92, 0.19, 1.27, 'cap');
  wall.place(0, y, z, 0, () => {
    wall.band(1.43, 2.11, 0.04, 'grout', 1, 48);
    wall.band(1.422, 1.58, 0.29, 'brass', 1.1, 48);
    wall.band(1.427, 1.474, 0.302, 'gilt', 1.15, 48);
    for (let i = 0; i < 20; i++) {
      const a = i * TAU / 20;
      const keystone = i % 5 === 0;
      wall.place(Math.sin(a) * 1.85, 0, Math.cos(a) * 1.85, a, () => {
        const h = keystone ? 0.5 : 0.34 + rand() * 0.06;
        wall.block(0, -0.34, 0, 0.56, h + 0.34, keystone ? 0.86 : 0.64, keystone ? 'cap' : 'stone', 0.074);
        if (keystone) {
          wall.block(0, h, 0, 0.35, 0.09, 0.35, 'brass', 0.03, 1, TAU / 8);
          wall.puff(0, h + 0.095, 0, 0.152, 0.095, 0.23, 'rune', 1.5, 0, 4);
        } else {
          wall.block(0, h, 0, 0.078, 0.021, i % 2 ? 0.13 : 0.27, 'gilt', 0.01);
        }
      });
    }
  }, pitch);
  for (const sign of [-1, 1]) pier(wall, sign * 2.23, -11.86, 2.38, -sign * 0.11, rand);
}

export function ruins() {
  const wall = new Batch(), rand = random(9023);
  arch(wall, rand);
  for (const side of [-1, 1]) {
    pier(wall, side * 11.74, 0, side > 0 ? 2.03 : 2.43, -side * 1.05, rand);
    pier(wall, side * 8.33, -8.48, side > 0 ? 2.87 : 2.19, -side * 0.56, rand);
    // Fallen courses, with more negative space and low rubble in front.
    for (let i = 0; i < 24; i++) {
      if ([2, 3, 4, 9, 14, 15, 17, 21].includes(i)) continue;
      const a = side * (0.245 + 0.113 * i);
      const r = 11.72 + rand() * 0.15;
      const levels = i < 6 ? 1 : i < 12 ? 1 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 3);
      wall.place(r * Math.sin(a), 0, r * Math.cos(a), a, () => {
        const h = 0.48;
        for (let j = 0; j < levels; j++) {
          const key = j === levels - 1 ? 'cap' : 'stone';
          wall.block(0, j * h, 0, 1.3, h, 0.95, key, 0.069, 0.67 + rand() * 0.27, rand() * 0.096);
        }
        for (let k = 0; k < 3; k++) {
          wall.puff(0.49 - k * 0.34, h * levels, 0.2 * Math.cos(i + k),
            0.24 + rand() * 0.2, 0.11 + 0.1 * rand(), 0.39, k % 2 ? 'ivy' : 'moss', 0.86 + rand() * 0.18, i);
        }
      });
    }
  }
  return wall;
}

// Three spiralling ribbons on a deep pool. The pivot is local to the tilted
// arch, so a single rigid rotation moves the water without a fragment shader.
export function portal() {
  const pool = new Batch();
  const center = pool.point(0, 0, 0, 'well');
  const n = 48;
  for (const [x, z] of circle(n)) {
    const k = pool.point(x * 1.12, 0, z * 1.12, 'magic', 0.57);
    pool.point(x * 1.48, 0, z * 1.48, 'magic', 1.08);
    const j = k === n * 2 - 1 ? 1 : k + 2;
    pool.indices.push(center, k, j);
    pool.quad(k, k + 1, j + 1, j);
  }
  pool.band(1.325, 1.394, 0.014, 'rune', 1.32, n);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j <= 30; j++) {
      const t = j / 30, a = i * TAU / 3 + t * 4.9, r = 0.13 + t * 1.16;
      const s = Math.sin(a), c = Math.cos(a);
      const w = 0.012 + 0.17 * Math.sin(t * Math.PI);
      const k = pool.point(r * s, 0.007, r * c, 'magic', 0.53 + t * 0.5);
      pool.point((r + w) * s, 0.007, (r + w) * c, 'rune', 0.66 + t * 0.35);
      if (j) pool.quad(k - 2, k - 1, k + 1, k);
    }
  }
  return pool;
}
