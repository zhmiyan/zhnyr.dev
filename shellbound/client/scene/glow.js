import { Group } from 'three';
import { families } from '../../content/grotto.js';
const gold = 0xffb438,
  cream = 0xffefc4,
  ink = 0x332234;
const sides = [-1, 1];
function star({ box }, x, y, z, r, c = cream) {
  for (const a of [0, Math.PI / 2]) box(c, x, y, z, r * 0.32, r * 2.1, r * 0.26, a);
}
export function glowMoth(parent, part, { moth, spotted }) {
  if (!moth) return;
  const t = families[moth],
    node = new Group();
  node.name = 'moth:' + moth;
  parent.add(node);
  node.userData.panel = 'studio';
  const wings = sides.map((s) => {
    const wing = part(node, 'studio', (g) => {
      const { orb, rod } = g;
      for (const [x, y, rx, ry, tilt] of [
        [0.476, 0.165, 0.507, 0.288, 0.69],
        [0.382, -0.222, 0.329, 0.219, -0.616],
      ]) {
        orb(t.trim, s * x, y, 0, rx, ry, 0.115, s * tilt);
        orb(t.wing, s * x, y, 0.041, rx * 0.91, ry * 0.865, 0.119, s * tilt);
        orb(cream, s * (x - 0.112), y - 0.033, 0.14, rx * 0.385, ry * 0.321, 0.042, s * tilt);
      }
      for (let j = 0; j < 3; j++)
        orb(cream, s * (0.613 + j * 0.069), 0.432 - j * 0.099, 0.139, 0.036 - j * 0.005);
      if (spotted) {
        star(g, 0.58 * s, 0.244, 0.186, 0.101);
        orb(t.trim, 0.461 * s, -0.273, 0.163, 0.079);
        orb(gold, 0.461 * s, -0.273, 0.189, 0.058);
      }
      rod(t.trim, [s * 0.41, -0.302, 0], [s * 0.594, -0.592, 0], 0.031);
      orb(t.wing, 0.601 * s, -0.604, 0, 0.066, 0.101, 0.064, -s * 0.243);
    });
    wing.name = 'wing:' + s;
    return wing;
  });
  part(node, 'studio', (g) => {
    const { orb, rod, box } = g;
    orb(t.trim, 0, -0.145, 0.051, 0.143, 0.307, 0.163);
    orb(gold, 0, -0.139, 0.107, 0.134, 0.29, 0.148);
    for (let j = 0; j < 3; j++)
      orb(j === 1 ? t.trim : cream, 0, -0.245 + j * 0.064, 0.212, 0.107, 0.035, 0.054);
    for (let j = -3; j <= 3; j++) orb(cream, j * 0.057, -0.093 + 0.009 * j * j, 0.207, 0.078);
    orb(0xffc047, 0, 0.126, 0.169, 0.295, 0.262, 0.206);
    orb(0xffdf84, 0, 0.101, 0.243, 0.245, 0.197, 0.161);
    for (const s of sides) {
      rod(ink, [s * 0.103, 0.261, 0.172], [s * 0.247, 0.537, 0.137], 0.014);
      rod(ink, [s * 0.247, 0.537, 0.137], [s * 0.334, 0.611, 0.128], 0.014);
      orb(gold, s * 0.342, 0.624, 0.127, 0.065);
      orb(cream, s * 0.328, 0.64, 0.178, 0.022);
      orb(ink, s * 0.115, 0.134, 0.391, 0.05, 0.064, 0.036);
      orb(0xfffdf4, s * 0.115 - 0.013, 0.157, 0.426, 0.016);
      orb(0xff826a, s * 0.178, 0.061, 0.356, 0.058, 0.027, 0.025);
      rod(ink, [0, 0.058, 0.406], [s * 0.041, 0.081, 0.405], 0.009);
      orb(cream, s * 0.084, -0.086, 0.306, 0.057, 0.042, 0.053, s * 0.233);
    }
    box(t.wing, 0, 0.288, 0.334, 0.081, 0.081, 0.025, Math.PI / 4);
  });
  return {
    node,
    flap(time) {
      wings.forEach(
        (wing, i) => (wing.rotation.y = (i ? 1 : -1) * (0.193 + 0.421 * Math.sin(5.372 * time))),
      );
    },
  };
}
export function necklace(parent, part, jewels) {
  if (!jewels?.length) return;
  const root = new Group();
  parent.add(root);
  part(root, 'studio', ({ orb, rod }) => {
    let prev;
    for (let i = -18; i <= 18; i++) {
      const x = i * 0.098,
        p = [x, 0.422 * x * x, 0];
      if (prev) rod(0x974322, prev, p, 0.041);
      orb(i % 2 ? gold : cream, x, p[1], 0.043, i % 2 ? 0.073 : 0.049);
      prev = p;
    }
  });
  jewels.forEach((key, i) => {
    const x = (i - 1) * 0.912,
      shade = families[key];
    const gem = part(
      root,
      'studio',
      (g) => {
        const { orb, box, rock } = g;
        orb(gold, 0, 0.251, 0, 0.085);
        box(gold, 0, 0, 0.019, 0.442, 0.442, 0.137, Math.PI / 4);
        box(shade.trim, 0, 0, 0.093, 0.36, 0.36, 0.071, Math.PI / 4);
        rock(shade.wing, 0, 0, 0.135, 0.216, 0.234, 0.117);
        star(g, -0.073, 0.071, 0.246, 0.054);
      },
      x,
      0.422 * x * x - 0.173,
      0.082,
    );
    gem.name = `stone:${i}:${key}`;
    if (i === 1) gem.scale.setScalar(1.239);
  });
  return root;
}
export function travelingLights(body, part, glow) {
  const chain = necklace(body, part, glow.jewels);
  if (chain) chain.position.set(-0.062, 2.62, 2.251);
  const moth = glowMoth(body, part, glow);
  if (!moth) return;
  moth.node.scale.setScalar(0.75);
  return (t) => {
    moth.flap(t);
    moth.node.position.set(
      -2.755 + 0.23 * Math.cos(t * 1.18),
      2.674 + 0.31 * Math.sin(t * 1.841),
      1.58 + 0.189 * Math.cos(t),
    );
    moth.node.rotation.set(-0.226, 0.298, 0.182 * Math.cos(t * 1.45));
  };
}
