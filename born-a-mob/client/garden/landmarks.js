import { Batch, circle, random, TAU } from './kit.js';

// Radial profiles read bottom to top: [height, radius, material, value].
function turn(b, sides, profile) {
  b.loft(circle(sides, Math.PI / sides), profile.map(([y, r, key, light]) => [y, r, r, key, light]));
}

function toadstool(b, cottage) {
  turn(b, cottage ? 9 : 6, [
    [0, 0.81, 'bark', 0.58], [0.25, 0.77, 'ivory', 0.73], [1.25, 0.59, 'ivory'],
    [1.57, 0.7, 'ivory', 0.72], [1.64, 1.16, 'ivory'], [1.78, 1.29, 'roof', 0.66],
    [2.07, 1.23, 'roof'], [2.61, 0.82, 'tile'], [2.84, 0.33, 'tile', 1.08],
  ]);
  for (let k = 0; k < 6; k += cottage ? 1 : 2) {
    const a = k * TAU / 6;
    const r = k % 2 ? 1.03 : 0.71;
    if (cottage) {
      b.puff(r * Math.sin(a), k % 2 ? 2.31 : 2.64, r * Math.cos(a), 0.195, 0.147, 0.19, 'ivory', 0.97, k);
    } else {
      // At this scale a four-face cap marking reads like the full button.
      b.place(r * 0.86 * Math.sin(a), 2.72, r * 0.86 * Math.cos(a), a,
        () => b.loft(circle(6), [[0, 0.22, 0.22, 'ivory']]), 0.48);
    }
  }
  if (!cottage) return;
  b.block(0, 0.06, 0.66, 0.68, 0.95, 0.25, 'bark');
  b.puff(0, 0.96, 0.665, 0.35, 0.35, 0.163, 'bark', 1, 0, 8);
  b.puff(0.19, 0.54, 0.811, 0.065, 0.062, 0.06, 'gilt', 1.34);
  for (const a of [-1.13, 1.13]) {
    b.place(0, 0, 0, a, () => {
      b.puff(0, 0.85, 0.627, 0.32, 0.34, 0.15, 'bark', 0.81, 0, 8);
      b.puff(0, 0.85, 0.697, 0.241, 0.262, 0.104, 'lamp', 1.79, 0, 8);
      b.block(0, 0.83, 0.78, 0.462, 0.05, 0.06, 'brass', 0.01);
      b.block(0, 0.63, 0.78, 0.052, 0.44, 0.06, 'brass', 0.01);
    });
  }
  b.place(0.68, 2.4, -0.27, 0, () => {
    turn(b, 6, [[0, 0.19, 'stone'], [0.68, 0.19, 'stone'], [0.7, 0.26, 'cap'], [0.88, 0.26, 'cap']]);
    turn(b, 6, [[0.89, 0.16, 'grout']]);
  });
}

function smelter(b) {
  turn(b, 8, [
    [0, 1.08, 'grout'], [0.32, 1.06, 'stone'], [0.46, 0.88, 'brass'],
    [1.53, 0.88, 'roof'], [1.65, 1, 'brass'], [1.82, 1, 'brass'],
    [2.29, 0.58, 'stone'], [2.43, 0.56, 'brass'], [2.52, 0.55, 'roof'],
    [3.5, 0.43, 'grout'], [3.54, 0.53, 'brass'], [3.71, 0.53, 'brass'],
  ]);
  turn(b, 8, [[3.72, 0.43, 'lamp', 1.71]]);
  for (const sign of [-1, 1]) {
    b.place(sign * 0.98, 0, -0.11, 0, () => {
      turn(b, 7, [[0, 0.31, 'grout'], [1.55, 0.23, 'brass'], [1.68, 0.3, 'brass'],
        [1.78, 0.26, 'stone'], [2.46, 0.23, 'grout'], [2.51, 0.29, 'brass'], [2.63, 0.29, 'brass']]);
      turn(b, 7, [[2.64, 0.21, 'lamp', 1.8]]);
    });
  }
  b.block(0, 0.27, 0.795, 1.39, 1.28, 0.4, 'grout', 0.09);
  b.block(0, 0.51, 1.003, 1.09, 0.863, 0.105, 'lamp', 0.05, 1.51);
  for (let i = -2; i <= 2; i++) b.block(i * 0.208, 0.49, 1.068, 0.094, 0.94, 0.095, 'stone', 0.019);
  b.block(0, 0.36, 1.086, 1.37, 0.135, 0.21, 'brass');
}

function spire(b) {
  turn(b, 10, [
    [0, 0.98, 'stone'], [0.25, 0.91, 'cap'], [0.4, 0.8, 'brass'],
    [2.21, 0.74, 'cap'], [2.36, 1.031, 'stone'], [2.59, 1.061, 'cap'],
    [2.75, 1.09, 'gilt'], [2.81, 1.21, 'roof'], [3.56, 0.71, 'tile'],
    [3.6, 0.8, 'roof'], [4.52, 0.217, 'tile'], [4.81, 0.12, 'gilt'],
  ]);
  for (let i = -2; i <= 2; i++) {
    b.place(0, 0, 0, i * 0.628, () => {
      b.block(0, 1.06, 0.716, 0.36, 0.95, 0.092, 'grout');
      b.block(0, 1.13, 0.77, 0.215, 0.801, 0.061, 'lamp', 0.03, 1.96);
      b.block(0, 0.97, 0.76, 0.46, 0.13, 0.19, 'brass');
    });
  }
  b.puff(0, 4.89, 0, 0.17, 0.187, 0.17, 'gilt', 1.5);
  b.place(0, 5.36, 0, 0, () => {
    for (let i = 0; i <= 17; i++) {
      const t = i / 17, a = 2.81 + t * 4.98;
      const x = Math.sin(a), z = Math.cos(a);
      const inner = 0.45 - 0.196 * Math.sin(t * Math.PI);
      const k = b.point(x * inner, 0, z * inner, 'gilt', 1.27);
      b.point(x * 0.46, 0, z * 0.46, 'ivory', 1.47);
      if (i) b.quad(k - 2, k - 1, k + 1, k);
    }
  }, 1.05);
}

function crystal(b) {
  turn(b, 5, [[0, 0.31, 'well'], [0.72, 0.48, 'magic'], [1.97, 0.38, 'rune'], [2.78, 0.012, 'ivory', 1.36]]);
}

function coals(b, rand) {
  // Broken concentric seams of exposed lava outside the ward.
  for (let j = 0; j < 18; j++) {
    const start = j * TAU / 18 + 0.026;
    for (let k = 0; k <= 12; k++) {
      const a = start + 0.023 * k, r = 10.95 + 0.24 * rand();
      const x = Math.sin(a), z = Math.cos(a);
      const w = 0.012 + 0.17 * Math.sin(k * Math.PI / 12);
      const id = b.point(r * x, 0.021, r * z, 'lamp', 2.1);
      b.point((r + w) * x, 0.021, (r + w) * z, 'magic', 1.76);
      if (k) b.quad(id - 2, id - 1, id + 1, id);
    }
  }
}

// Intentionally low contrast: these are worn into the edge of the lawn,
// never as bright as loot, the ward itself or a combat telegraph.
function tracery(b, chapter) {
  const rand = random(623);
  for (let j = 0; j < 16; j++) {
    const a = (j + 0.48) * TAU / 16;
    const x = Math.sin(a), z = Math.cos(a);
    if (chapter === 1) {
      // Riveted channel segments, with staggered gaps at the old joins.
      b.place(9.28 * x, 0.011, 9.28 * z, a, () => {
        const r = 0.88 + 0.25 * rand();
        const plate = [[-1, 0.22], [1, 0.22], [1.32, 0], [1, -0.22], [-1, -0.22], [-1.32, 0]];
        b.loft(plate, [[0, r, 1, 'shade', 1.47], [0.006, r * 0.95, 0.78, 'worn', 0.58]]);
        for (const side of [-1, 1]) {
          b.place(r * side, 0.009, 0, 0, () => b.loft(circle(6), [[0, 0.08, 0.08, 'worn', 0.73]]));
        }
      });
      continue;
    }
    for (let k = 0; k < 5; k++) {
      const r = 7.08 + 2.25 * rand(), dx = rand() * 1.6 - 0.8;
      const s = 0.108 + 0.14 * rand();
      b.place(x * r + z * dx, 0.011 + k * 0.0005, z * r - x * dx, chapter ? 0 : TAU * rand(), () => {
        if (chapter === 0) {
          const key = rand() < 0.65 ? 'sun' : 'moss';
          const root = b.point(0, 0, -s, key, 0.42);
          const tip = b.point(0, 0, s * 1.24, key, 0.88);
          const left = b.point(-s * 0.53, 0, -0.13 * s, key, 0.63);
          const right = b.point(s * 0.48, 0, -0.12 * s, key, 0.76);
          b.indices.push(root, left, tip, root, tip, right);
        } else {
          const center = b.point(0, 0, 0, 'fleck', 0.76);
          for (const [u, v] of circle(8)) {
            const d = Math.abs(u * v) > 0.3 ? 0.27 * s : s;
            const i = b.point(u * d * 0.77, 0, v * d, 'worn', 0.84);
            b.indices.push(center, i, i === center + 8 ? center + 1 : i + 1);
          }
        }
      });
    }
  }
}

export function landmarks(chapter) {
  const b = new Batch(chapter), rand = random(881);
  for (const side of [-1, 1]) {
    for (const [angle, radius, size] of [[1.26, 12.32, 0.77], [1.9, 12.34, 1.02], [2.62, 12.85, 0.83]]) {
      const x = side * Math.sin(angle) * radius, z = Math.cos(angle) * radius;
      b.place(x, 0, z, -side * 0.45, () => {
        if (chapter === 0) toadstool(b, true);
        else if (chapter === 1) smelter(b);
        else spire(b);
      }, 0, size);
    }
    // Shorter clusters carry the chapter's silhouette across the foreground.
    for (const a of [0.28, 0.68, 1.09, 1.74, 2.22, 2.91]) {
      const r = 12.02 + 0.56 * Math.cos(a);
      b.place(side * Math.sin(a) * r, 0, Math.cos(a) * r, -side * a, () => {
        for (let k = -1; k <= 1; k++) {
          const s = (k ? 0.21 : 0.36) * (rand() * 0.77 + 0.83);
          b.place(k * 0.47, 0, 0.21 * rand(), k * 1.59, () => {
            if (chapter === 0) toadstool(b, false);
            else if (chapter === 1) turn(b, 6, [[0, 1, 'grout'], [2, 0.95, 'stone'], [2.22, 0.88, 'lamp', 1.84]]);
            else crystal(b);
          }, k ? 0.37 : 0, s);
        }
      });
    }
  }
  if (chapter === 1) coals(b, rand);
  tracery(b, chapter);
  return b;
}
