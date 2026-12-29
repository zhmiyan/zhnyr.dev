import { Batch, TAU, circle, random } from './kit.js';

function fir(b, s, rand, near) {
  if (near) {
    b.loft(circle(7), [[0, 0.41, 0.38, 'bark', 0.45], [s * 1.84, 0.18, 0.18, 'bark']]);
  }
  // Overhung skirts, their dark scalloped undersides visible from the side.
  for (let j = 0; j < 3; j++) {
    const y = s * (0.78 + j * 0.98);
    const w = s * (1.38 - 0.24 * j);
    const col = j === 2 && near ? 'mint' : 'pine';
    b.place(j * s * 0.087, y, 0, rand() * TAU, () => {
      b.loft(circle(near ? 9 : 6), [
        [0, w, w, 'cedar', 0.65],
        [s * 0.28, w * 0.92, w * 0.92, col, near ? 0.88 : 0.51],
        [s * 1.86, w * 0.07, w * 0.07, col, near ? 1.3 : 0.82],
      ]);
    });
  }
}

function linden(b, s, rand, tint) {
  b.loft(circle(7), [
    [0, s * 0.77, s * 0.66, 'bark', 0.43],
    [s * 0.55, s * 0.39, s * 0.36, 'bark', 0.87],
    [s * 2.5, s * 0.28, s * 0.29, 'bark', 0.95],
  ]);
  for (let i = 0; i < 3; i++) {
    b.place(0, 1.27 * s, 0, i * TAU / 3, () => {
      b.loft(circle(5), [[0, 0.23 * s, 0.23 * s, 'bark'], [1.4 * s, 0.14, 0.14, 'bark']]);
    }, 0.69);
  }
  const base = tint === 'lime' ? 'ivy' : 'pine';
  b.puff(0, 2.32 * s, 0, 1.56 * s, 0.93 * s, 1.49 * s, base, 0.88, rand(), 8);
  for (let k = 0; k < 6; k++) {
    const a = k * TAU / 6, w = (0.76 + rand() * 0.41) * s;
    const x = Math.sin(a) * s, z = Math.cos(a) * s;
    const y = s * (2.39 + 0.63 * rand());
    b.puff(x, y, z, w, w * 0.9, w * 0.92, k % 3 ? tint : base, 0.72 + rand() * 0.28, rand() * 3, 7);
    if (k % 2 === 0) b.puff(x * 1.32, y + 0.46 * w, z * 1.32, w * 0.49, w * 0.48, w * 0.57, tint, 1.02, a);
  }
  b.puff(-0.18 * s, 3.59 * s, 0, 1.31 * s, 1.07 * s, 1.24 * s, tint, 1, rand() * 3, 8);
  b.puff(0.71 * s, 3.68 * s, 0.55 * s, 0.69 * s, 0.64 * s, 0.8 * s, tint, 1.09, rand() * 3, 6);
}

export function forest() {
  const b = new Batch(), rand = random(203);
  // Simpler silhouettes in the second and third ranks. No need for a sky
  // quad, or for fully modelled trunks all the way out under the fog.
  for (let i = 0; i < 44; i++) {
    const a = (i + rand() * 0.53) * TAU / 44;
    const x = Math.sin(a), z = Math.cos(a);
    const r = 20.4 + rand() * 1.5;
    const h = 2.38 + rand() * 1.96;
    b.puff(x * 26, 1, z * 26, 4.76, h * 1.22, 4.75, 'cedar', 0.67, a);
    b.puff(x * r, 0.06, z * r, 3.24, h * 0.6, 3.16, 'cedar', 0.8, a);
    if (i % 3) b.place(x * r, 0, z * r, a, () => fir(b, 0.82 + rand() * 0.76, rand, false));
    else b.puff(x * r, h * 0.72, z * r, 3.15, h * 0.78, 3.15, 'pine', 0.65, a, 7);
  }

  for (let i = 0; i < 29; i++) {
    const a = (i + 0.38 + rand() * 0.28) * TAU / 29;
    const front = Math.max(0, Math.cos(a));
    const r = 14.22 + 2.1 * front + rand() * 1.11;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const s = (0.77 + 0.42 * rand()) * (1 - 0.11 * front);
    b.place(x, 0, z, a + rand() * 0.7, () => {
      if (i % 3 === 1) fir(b, s * 1.15, rand, true);
      else linden(b, s, rand, ['mint', 'pine', 'lime', 'pine', 'mint', 'ivy'][i % 6]);
    });
    if (Math.abs(x) > 2.1) {
      b.puff(x, 0.17, z, 1.93, 0.8, 1.78, 'cedar', 0.68, a);
      b.puff(x * 0.94, 0.24, z * 0.94, 1.17, 0.98, 1.29, 'ivy', 0.81, a);
    }
  }
  return b;
}

function fern(b, x, z, s, rand) {
  for (let i = 0; i < 6; i++) {
    const a = rand() * 0.45 + i * TAU / 6;
    const u = Math.sin(a), v = Math.cos(a);
    const h = (0.46 + rand() * 0.32) * s, d = s * (i % 2 ? 0.66 : 0.39);
    const w = 0.153 * s, mx = x + d * u * 0.46, mz = z + d * v * 0.46;
    const key = i % 2 ? 'mint' : 'moss';
    // A folded midrib catches a different tint on each side of the leaf.
    const base = b.point(x, 0.023, z, 'cedar', 0.62);
    const left = b.point(mx - w * v, h * 0.66, mz + w * u, key, 0.87);
    const rib = b.point(mx, h * 0.84, mz, key, 1.17);
    const right = b.point(mx + w * v, h * 0.66, mz - w * u, key, 0.69);
    const tip = b.point(x + u * d, h, z + v * d, 'lime', 1.09);
    b.indices.push(base, left, rib, base, rib, right, left, tip, rib, rib, tip, right);
  }
}

function flower(b, x, z, s, key, a) {
  const y = 2.08 * s;
  b.indices.push(b.point(x - 0.026, 0.015, z, 'ivy'), b.point(x + 0.024, 0.015, z, 'ivy'), b.point(x, y, z, 'moss'));
  b.place(x, y, z, a, () => {
    for (const [u, v] of circle(5)) {
      const w = 0.367 * s;
      b.quad(b.point(0, 0, 0, key, 0.84),
        b.point(0.61 * s * u - w * v, 0.14 * s, 0.61 * s * v + w * u, key),
        b.point(s * u, 0.41 * s, s * v, key, 1.17),
        b.point(0.61 * s * u + w * v, 0.14 * s, 0.61 * s * v - w * u, key));
    }
    b.loft(circle(6), [[0.14 * s, 0.325 * s, 0.325 * s, 'lamp', 1.11]]);
  }, 0.44);
}

export function understory() {
  const b = new Batch(), rand = random(9138);
  // Broken ledges and shadowed shoulders between the walls and tree line.
  for (let i = 0; i < 57; i++) {
    const a = (i + rand() * 0.34) * TAU / 57;
    const r = 12.82 + 0.93 * rand();
    if (Math.abs(Math.sin(a) * r) < 1.81) continue;
    b.place(r * Math.sin(a), 0, r * Math.cos(a), a, () => {
      const h = 0.67 + rand() * 0.79;
      const w = 0.78 + rand() * 0.71;
      if (i % 3 === 1) {
        b.loft(circle(7, rand()), [
          [0, w, 1.03, 'grout', 0.56], [h * 0.65, 0.79 * w, 0.75, 'stone', 0.87],
          [h, 0.48 * w, 0.52, 'cap', 0.82],
        ]);
        b.puff(-0.29, h, 0.085, w * 0.53, 0.16, 0.59, 'moss', 0.9, a);
      } else {
        b.puff(0.1, 0.32, 0, w, h * 0.85, 1.23, 'pine', 0.79, a, 7);
        b.puff(0.35, 0.48, -0.4, w * 0.66, h * 0.56, 0.88, 'ivy', 0.92, rand());
      }
      for (let j = 0; j < 3; j++) {
        const s = 0.3 + 0.37 * rand();
        b.puff(rand() * w * 1.6 - 0.71, 0.19, -0.55 - 0.45 * rand(), s, s * 0.79, s * 0.91,
          j === 0 ? 'stone' : j === 1 ? 'ivy' : 'pine', 0.65 + rand() * 0.34, rand() * TAU);
      }
    });
  }
  // Scattered clusters, not a hedge of evenly spaced individual flowers.
  for (let i = 0; i < 96; i++) {
    const a = (i + 0.63 * rand()) * TAU / 96;
    if (Math.abs(Math.sin(a)) < 0.113) continue;
    const r = 11.12 + rand() * (i % 3 ? 0.24 : 1.51);
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const s = 0.39 + rand() * 0.41;
    fern(b, x, z, s, rand);
    fern(b, x - 0.22 * Math.cos(a), z + 0.22 * Math.sin(a), s * 0.66, rand);
    if (i % 2) {
      const key = i % 3 ? 'ivory' : 'blossom';
      for (let j = -1; j <= 1; j++) {
        const offset = j * 0.24 + rand() * 0.135;
        flower(b, x + Math.cos(a) * offset, z - Math.sin(a) * offset,
          0.141 + rand() * 0.087, key, rand() * TAU);
      }
    } else {
      b.puff(x, 0.075, z, 0.32, 0.21, 0.26, 'stone', 0.86, a);
    }
  }
  return b;
}
