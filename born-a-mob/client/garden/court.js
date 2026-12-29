import * as THREE from 'three';
import { Batch, TAU, random, circle } from './kit.js';

export function meadow() {
  const lawn = new Batch();
  const rand = random(790);
  // Keep the hand-painted detail in the playable clearing. The last rows
  // stretch out into the fog, including on ultrawide or portrait screens.
  const half = 35;
  const stride = 2 * half + 1;
  const coord = n => {
    if (Math.abs(n) === half) return Math.sign(n) * 80;
    const t = Math.max(0, Math.abs(n) - 23);
    return n * 0.48 + Math.sign(n) * t * t * 0.16 + (rand() - 0.5) * 0.19;
  };
  for (let j = -half; j <= half; j++) {
    for (let i = -half; i <= half; i++) {
      const x = coord(i), z = coord(j);
      const r = Math.hypot(x, z);
      const wash = Math.sin(x * 1.9 + z) * Math.cos(z * 1.6 - x * 0.8);
      const mottling = Math.cos(x * 3.7 + z * 5.8) * Math.sin(z * 4.5 - x * 4.6);
      const light = 0.95 + 0.12 * wash + 0.085 * mottling + rand() * 0.1;
      const sun = 0.45 * Math.cos(r * 0.25) + 0.12 * Math.cos(x * 0.8 - z) + 0.12 * wash;
      const edge = Math.max(0, (r - 8.5) / 2);
      const dapple = r <= 10.5 ? sun - edge : Math.max(-1, (12 - r) / 12 + 0.12 * wash);
      const id = lawn.point(x, 0, z, r <= 10.5 ? 'lawn' : 'shade', light,
        r > 10.5 ? 'deep' : dapple > 0 ? 'sun' : 'shade', Math.min(1, Math.abs(dapple)));
      if (i > -half && j > -half) lawn.quad(id - stride - 1, id - 1, id, id - stride);
    }
  }
  return lawn;
}

export function ward() {
  const rim = new Batch();
  const rand = random(4663);
  rim.band(9.86, 10.13, 0.012, 'grout');
  rim.band(9.922, 10.06, 0.021, 'brass');
  rim.band(9.955, 10.034, 0.03, 'rune', 1.25);
  rim.band(10.11, 10.71, 0.055, 'grout', 0.68);
  const count = 80;
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count;
    const r = 10.49 + rand() * 0.04;
    const y = 0.105 + 0.055 * rand();
    rim.place(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => {
      rim.block(0, 0, 0, 0.793, y, 0.66, i % 5 === 0 ? 'cap' : 'stone', 0.045, 0.78 + 0.31 * rand());
      if (i % 10 === 0) {
        // Eight compass roses set like enamel pins in the curb.
        rim.loft(circle(8, TAU / 16), [
          [y, 0.385, 0.385, 'brass'], [y + 0.065, 0.33, 0.33, 'gilt'],
        ]);
        rim.place(0, y + 0.075, 0, 0, () => {
          rim.band(0.025, 0.255, 0, 'grout', 1, 8);
          for (let k = 0; k < 4; k++) {
            rim.place(0, 0.005, 0, k * TAU / 4, () => {
              rim.quad(rim.point(0, 0, 0, 'gilt'), rim.point(-0.068, 0, 0.08, 'rune'),
                rim.point(0, 0, 0.24, 'rune'), rim.point(0.068, 0, 0.08, 'rune'));
            });
          }
        });
      } else if (i % 5 === 0) {
        rim.block(0, y, 0, 0.24, 0.035, 0.24, 'brass', 0.01, 1, TAU / 8);
        rim.block(0, y + 0.035, 0, 0.14, 0.02, 0.14, 'gilt', 0.005, 1, TAU / 8);
      }
    });
  }
  return rim;
}

export function footpaths() {
  const path = new Batch();
  const rand = random(149);
  // Flat pairs of tapered brush strokes rather than upright grass in combat.
  for (let i = 0; i < 290; i++) {
    const r = 9.58 * Math.sqrt(rand()), angle = TAU * rand();
    const x = Math.sin(angle) * r, z = Math.cos(angle) * r;
    const key = i % 5 ? 'sun' : 'fleck';
    const light = 0.85 + 0.19 * rand() - r * r * 0.0032;
    const size = 0.07 + rand() * 0.12;
    const y = 0.004 + 0.002 * rand();
    for (let j = 0; j < 2; j++) {
      const k = size * (j ? 1 : 0.67);
      const u = x + j * size * 0.7;
      path.indices.push(path.point(u - k * 0.29, y, z, key, light),
        path.point(u + k * 0.29, y, z, key, light),
        path.point(u + k * (j ? 0.51 : -0.28), y, z - k, key, light));
    }
  }

  // Staggered, chipped pavers gradually disappear into the grass. The
  // innermost course sits flush below combat marks and actor shadows.
  for (const sign of [-1, 1]) {
    for (let row = -6; row < 19; row++) {
      if (row === -1) continue;
      const z = 11.17 + row * 0.61;
      const bend = row > 0 ? 1.69 * Math.sin(row * 0.35) - row * 0.22 : 0.35 * Math.sin(row);
      for (let col = -1; col <= 1; col++) {
        if (row < -2 && rand() < 0.4 && col) continue;
        const x = col * 0.87 + bend + (row % 2 ? 0.12 : -0.09);
        const taper = row < 0 ? 1.1 + row * 0.093 : 1;
        const w = taper * (0.37 + rand() * 0.1), d = taper * (0.25 + rand() * 0.08);
        const h = row < 0 ? 0.014 + rand() * 0.004 : 0.06 + rand() * 0.042;
        const ink = row < 0 ? 'worn' : rand() > 0.3 ? 'stone' : 'cap';
        const light = 0.73 + rand() * 0.27;
        path.place(x * sign, 0, (z + 0.078 * rand()) * sign, rand() * 0.3 - 0.15, () => {
          const hull = [[-0.6, 1], [0.65, 0.91], [1, 0.54], [1, -0.72], [0.4, -1], [-0.79, -0.93], [-1, -0.45], [-0.93, 0.6]];
          path.loft(hull, [[0.001, w, d, row < 0 ? 'lawn' : 'grout', 0.62], [h, w * 0.88, d * 0.84, ink, light]]);
        });
      }
    }
  }
  return path;
}

// One vertex-alpha wash for the contact shade under every wall, tree and
// ledge. It writes no depth, leaving the combat ink and actor shadows alone.
export function dapple() {
  const positions = [], colors = [], indices = [];
  const rand = random(1962), outline = circle(12);
  function stain(x, z, w, d, alpha) {
    const center = positions.length / 3;
    positions.push(x, 0.008, z);
    colors.push(255, 255, 255, Math.round(alpha * 255));
    for (const [u, v] of outline) {
      const k = positions.length / 3;
      positions.push(x + u * w, 0.008, z + v * d);
      colors.push(255, 255, 255, 0);
      indices.push(center, k, k === center + outline.length ? center + 1 : k + 1);
    }
  }
  for (const [u, v] of circle(51)) {
    const r = 11.54 + rand() * 0.46;
    stain(u * r + 0.16, v * r - 0.18, 1.41, 1.19, 0.47);
    stain(u * 14.92 + 0.58, v * 14.92 - 0.44, 2.46, 2.29, 0.33);
  }
  // Scalloped pools of cooler colour creep onto patches of the lawn.
  for (const angle of [-2.66, -2.09, -1.35, -0.45, 0.84, 1.63, 2.63]) {
    for (let i = 0; i < 8; i++) {
      const a = angle + rand() * 0.42 - 0.21, r = 9.23 + rand() * 1.51;
      stain(Math.sin(a) * r, Math.cos(a) * r, 0.84 + rand(), 0.78 + rand(), 0.13 + rand() * 0.08);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Uint8BufferAttribute(colors, 4, true));
  return geometry;
}
