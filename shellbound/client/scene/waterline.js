import { random } from './shapes.js';
import { spirits, side } from '../../content/moon.js';
import { Vector3 } from 'three';
const pink = 0xff709a,
  honey = 0xffc23d,
  cream = 0xffefb8;
export const pitch = 1.05;
const depth = 1 / Math.sin(pitch),
  mid = (side - 1) / 2;
export const anchor = (k) => new Vector3((k % side) - mid, 0, (Math.floor(k / side) - mid) * depth);
function lotus({ orb, log }, x, z, scale, bloom) {
  log(0x0d4c51, x, 0.031, z, 0.409 * scale, 0.084, 0.37 * scale);
  log(0x3aad7f, x, 0.072, z, 0.393 * scale, 0.045, 0.342 * scale);
  if (!bloom) return;
  for (let j = 0; j < 9; j++) {
    const a = (j * 2 * Math.PI) / 9;
    orb(
      j % 2 ? pink : 0xff9caf,
      x + 0.149 * scale * Math.sin(a),
      0.174 * scale,
      z + 0.149 * scale * Math.cos(a),
      0.084 * scale,
      0.088 * scale,
      0.173 * scale,
      0,
      -0.57,
      a,
    );
  }
  orb(cream, x, 0.217 * scale, z, 0.159 * scale, 0.082 * scale, 0.159 * scale);
  orb(honey, x, 0.268 * scale, z, 0.084 * scale);
}
function lamp({ log, orb, box, cone }, x, z) {
  log(0x733e35, x, 0.039, z, 0.461, 0.118, 0.445);
  log(0xffba58, x, 0.108, z, 0.455, 0.064, 0.423);
  for (let i = -2; i <= 2; i++)
    box(
      i % 2 ? 0xae6232 : 0xd88b51,
      x + 0.155 * i,
      0.144,
      z,
      0.152,
      0.058,
      0.784 - 0.067 * Math.abs(i),
    );
  log(0x5b3344, x, 0.205, z, 0.221, 0.101);
  log(0xff9834, x, 0.391, z, 0.183, 0.354);
  orb(cream, x, 0.401, z + 0.056, 0.166, 0.165, 0.15);
  for (const s of [-1, 1]) box(0x873c2c, x + s * 0.144, 0.401, z + 0.08, 0.036, 0.362, 0.045);
  cone(0xd84a38, x, 0.65, z, 0.287, 0.197, 0.267);
  orb(honey, x, 0.782, z, 0.061);
}
function star(scene, part, k) {
  const { x, z } = anchor(k);
  const light = part(
    scene,
    null,
    ({ orb, cone }) => {
      orb(honey, 0, 0, 0, 0.207, 0.207, 0.105);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        cone(honey, 0.202 * Math.sin(a), 0.202 * Math.cos(a), 0, 0.142, 0.336, 0.067, -a);
        cone(0xffef83, 0.18 * Math.sin(a), 0.18 * Math.cos(a), 0.044, 0.104, 0.258, 0.066, -a);
      }
      orb(0xffef83, 0, 0, 0.073, 0.16, 0.156, 0.059);
      orb(0xfffbd9, -0.046, 0.055, 0.126, 0.058, 0.038, 0.016, -0.63);
    },
    x,
    0.24,
    z + 0.107,
  );
  light.rotation.x = -pitch;
  light.name = 'star:' + k;
  return light;
}
function banks(g, rnd, tint) {
  const { orb, log, box, rock, rod } = g;
  box(0x092940, 0, -0.294, 0, 76, 0.18, 76);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * 22 - 11,
      z = rnd() * 22 - 11;
    if (Math.abs(x) < 3.38 && Math.abs(z) < 3.79) continue;
    if (i % 16 === 0) lotus(g, x, z, 0.55 + rnd() * 0.41, false);
    else
      orb(
        i % 3 ? 0x174461 : 0x1d5269,
        x,
        -0.19,
        z,
        0.09 + rnd() * 0.295,
        0.011,
        0.019 + rnd() * 0.043,
      );
  }
  for (const sign of [-1, 1])
    for (let j = 0; j < 24; j++) {
      const left = j >= 12;
      const u = (j % 12) * 0.541 - 3.0;
      const x = left ? sign * 3.29 : u,
        z = (left ? u : sign * 3.27) * depth;
      rock(j % 2 ? 0x233a5b : 0x2c4d64, x, -0.101, z, 0.404, 0.298, 0.419);
      if (j % 3 === 0) {
        for (let a = -1; a <= 1; a++) {
          const h = 0.282 + rnd() * 0.34;
          rod(0x43ab98, [x, 0.053, z], [x + a * 0.166, h, z], 0.03);
          orb(a === 0 ? tint : 0x44988d, x + a * 0.166, h, z, 0.056, 0.138, 0.056, -a * 0.284);
        }
      } else {
        orb(j % 2 ? 0x126169 : 0x258581, x, 0.147, z, 0.315, 0.128, 0.287);
        if (j % 4 === 1) orb(cream, x, 0.299, z, 0.059);
      }
      if (left && j % 4 === 0) {
        log(0x613331, x, 0.26, z, 0.105, 0.52);
        orb(0xffad42, x, 0.51, z, 0.127, 0.166, 0.127);
        orb(cream, x, 0.516, z + 0.053, 0.092, 0.147, 0.096);
      }
    }
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      const x = s * 3.52,
        z = v * 3.97;
      for (let i = 0; i < 10; i++) {
        const d = rnd();
        orb(
          i % 3 ? 0x1d726d : 0x18535e,
          x + s * (d - 0.19),
          0.13 + rnd() * 0.36,
          z + v * (rnd() - 0.2),
          0.291,
          0.23,
          0.539,
          0,
          0.35,
          rnd() * 4,
        );
      }
      lotus(g, x + s * 0.06, z + v * 0.77, 1.07, true);
    }
}
export function waterline(scene, part, p) {
  const rnd = random(p.dock * 79 + p.par),
    tint = spirits[p.spirit].color;
  part(scene, null, (g) => {
    banks(g, rnd, tint);
    const { box, orb, rock, log, rod } = g;
    box(0x107787, 0, -0.121, 0, 6.11, 0.15, 6.11 * depth);
    for (const [i, tile] of [...p.cells].entries()) {
      const { x, z } = anchor(i);
      box(
        [0x0e526c, 0x105c76, 0x115973][Math.floor(3 * rnd())],
        x,
        -0.056,
        z,
        0.985,
        0.069,
        0.985 * depth,
      );
      for (let j = 0; j < 3; j++)
        orb(
          j === 0 ? 0x23839a : 0x176d80,
          x + rnd() * 0.65 - 0.32,
          -0.012,
          z + (rnd() - 0.5) * 0.84,
          0.038 + rnd() * 0.098,
          0.01,
          0.022,
        );
      if (tile === '+') lotus(g, x, z, 1, true);
      if (tile === 'D') lamp(g, x, z);
      if (tile === '#') {
        rock(0x2d2b51, x, 0.151, z, 0.436, 0.411, 0.391);
        rock(0x716d96, x - 0.043, 0.28, z - 0.036, 0.327, 0.325, 0.31);
        rock(0xafa6ca, x - 0.121, 0.443, z - 0.073, 0.19, 0.136, 0.201);
        rock(0x434575, x + 0.228, 0.081, z + 0.191, 0.185, 0.207, 0.211);
      }
      if (tile === '@') {
        log(0x352473, x, 0.021, z, 0.438, 0.043, 0.446 * depth);
        for (let j = 1; j <= 38; j++) {
          const v = (k) => [
            x + Math.sin(k * 0.338) * k * 0.011,
            0.064,
            z + Math.cos(k * 0.338) * k * 0.011 * depth,
          ];
          rod(j < 24 ? 0xeab5ff : 0xb478ff, v(j - 1), v(j), 0.037);
        }
      }
    }
  });
  const stars = p.stars.map((k) => star(scene, part, k));
  const lights = part(scene, null, ({ orb }) => {
    for (let i = 0; i < 96; i++) {
      const x = rnd() * 14 - 7,
        z = rnd() * 16 - 8;
      if (Math.abs(x) > 3.38 || Math.abs(z) > 3.91)
        orb(i % 2 ? cream : tint, x, 0.35 + 0.74 * rnd(), z, 0.016 + 0.023 * rnd());
    }
  });
  return (t, mask) => {
    stars.forEach((light, j) => {
      light.visible = !(mask & (1 << j));
      light.position.y = 0.256 + 0.065 * Math.sin(t * 2 + j * 2);
      light.rotation.z = 0.136 * Math.cos(t * 2.1 + j);
    });
    lights.position.set(
      0.113 * Math.sin(t * 0.9),
      0.217 * Math.sin(t * 1.75),
      0.145 * Math.cos(t * 1.29),
    );
  };
}
