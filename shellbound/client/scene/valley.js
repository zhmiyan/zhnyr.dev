import { Color, Fog, Group } from 'three';
import { random } from './shapes.js';
const palettes = {
  meadow: [0xa1e3f1, 0x98c852, 0x469063, 0xf5d98b, 0x9ec97f, 0xfff2d2],
  lake: [0xa0d8df, 0x77bc91, 0x368878, 0xaadaad, 0x63a9ac, 0xd6f4ff],
  grove: [0xffbd89, 0xebaa50, 0xc95736, 0xedc178, 0xdd8262, 0xffd5ac],
  peak: [0x564d87, 0x9086bb, 0x483970, 0xbebdea, 0x796195, 0xdad7ff],
};
export function landscape(scene, part, id, sun) {
  const [sky, grass, tree, path, hill, haze] = palettes[id] || palettes.meadow;
  const water = id === 'lake',
    night = id === 'peak',
    rng = random(509);
  scene.background = new Color(sky);
  scene.fog = new Fog(haze, 29, 53);
  sun.color.setHex(haze);
  sun.intensity = night ? 1.37 : 2.09;
  const root = new Group();
  scene.add(root);
  part(root, null, ({ orb, box, cone, rock }) => {
    box(grass, 0, -0.21, 0, 99, 0.29, 72);
    box(path, 0, -0.055, 0, 95, 0.056, 4.2);
    box(water ? 0x55b6cf : 0x6bc7cf, 0, -0.026, -(water ? 7 : 8), 91, 0.031, water ? 9 : 3.6);
    for (let i = 0; i < 31; i++) {
      const x = -53 + 3.56 * i,
        h = rng() * 7 + 3;
      if (night) {
        cone(hill, x, h * 0.22, -18, 4.91, h, 4.6);
        cone(0xf2ecff, x, h * 0.606, -18, 1.22, h * 0.25, 1.2);
      } else orb(hill, x, -1, -17, 5.7, h * 0.71, 4.6);
      orb(tree, x, -0.53, -13, 3.24, 1.13 + rng() * 2.2, 1.7);
      for (let j = -1; j <= 1; j++)
        orb(
          night ? 0xffdb85 : 0xfff8e2,
          x + j,
          6.36 + h * 0.7,
          -14,
          night ? 0.063 : 1.54,
          night ? 0.06 : 1.1 - 0.44 * Math.abs(j),
          1,
        );
    }
    for (let i = 0; i < 90; i++)
      orb(0xe0fffb, rng() * 64 - 32, -0.001, -7 + rng() * 2 - 1, 0.12 + rng() * 0.49, 0.014, 0.086);
    for (let i = 0; i < 100; i++)
      rock(tree, rng() * 54 - 27, -0.17, -12 + rng() * 0.84, 0.28 + rng() * 0.742);
  });
  // Two contiguous strips wrap off camera; nothing new is allocated while walking.
  const strips = [];
  for (const x0 of [-42, 0, 42]) {
    const strip = part(
      root,
      null,
      ({ rock, cone, box, log }) => {
        for (let j = 0; j < 18; j++) {
          const x = j * 2.38 - 21,
            z = water ? -11.85 : -5.79,
            h = 1.3 + rng() * 2.95;
          log(0x904e2c, x, h * 0.29, z, 0.144, h * 0.64, 0.146);
          if (night || j % 3) {
            cone(tree, x, h * 0.578, z, h * 0.34, h * 0.74, h * 0.34);
            cone(j % 2 ? hill : tree, x, h * 0.81, z, h * 0.27, h * 0.67, h * 0.27);
          } else
            for (let k = -1; k <= 1; k++)
              rock(
                id === 'grove' ? 0xe96926 : 0xf9a09d,
                x + k * 0.6,
                h * 0.705 - 0.41 * Math.abs(k),
                z,
                0.981,
              );
        }
        for (let i = 0; i < 445; i++) {
          const x = rng() * 42 - 21,
            z = i % 3 ? 2.18 + rng() * 8 : -2.1 - rng() * (water ? 0.39 : 3);
          const h = 0.12 + rng() * 0.33;
          if (i % 2 === 0) {
            cone(tree, x, h * 0.36, z, 0.082, h, 0.081, rng() - 0.5);
            rock(
              [0xffdb50, 0xff836e, 0xfff9c7, 0xffa2b4][(i / 2) % 4],
              x,
              h * 0.86,
              z,
              0.083,
              0.093,
              0.1,
            );
          } else rock(i % 3 ? hill : tree, x, -0.064, z, h, 0.143, h * 0.72);
          if (i % 4 === 0)
            box(0xffedb5, x, -0.022, rng() * 4 - 2, 0.163 + rng() * 0.39, 0.014, 0.12);
        }
      },
      x0,
    );
    strips.push(strip);
  }
  const drops = part(root, null, ({ box }) => {
    for (let i = 0; i < 180; i++)
      box(
        water ? 0xe1faff : 0xffec9f,
        rng() * 32 - 16,
        rng() * 16 - 4,
        rng() * 13 - 7,
        water ? 0.016 : 0.047,
        water ? 0.282 : 0.048,
        0.022,
        -0.27,
      );
  });
  return {
    root,
    animate(t) {
      strips.forEach((s, i) => (s.position.x = i * 42 - 21 - ((t * 0.75 + 21) % 42)));
      drops.position.y = water ? -((t * 6) % 4) : 0.35 * Math.sin(t);
      drops.position.x = 0.45 * Math.sin(t * 0.7);
    },
  };
}
