import { spirits } from '../../content/moon.js';
const ink = 0x211734,
  cream = 0xffffe9,
  gold = 0xffb71b;
// One small moving batch per companion. Profiles share a face and a crown, not a pet slot.
export function spirit(parent, part, { id, crown }) {
  const { color: c, accent: a } = spirits[id];
  const friend = part(parent, 'atlas', ({ cone, orb, log, rod }) => {
    const aquatic = id === 'koi' || id === 'whale';
    orb(c, 0, 0, 0, 0.34, 0.297, 0.291);
    orb(a, 0, -0.092, 0.136, 0.288, 0.189, 0.172);
    for (const sign of [-1, 1]) {
      const x = sign * 0.12;
      orb(ink, x, 0.004, 0.298, 0.039, 0.055, 0.031);
      orb(cream, x - 0.008, 0.025, 0.323, 0.014);
      orb(0xff8494, sign * 0.201, -0.059, 0.253, 0.051, 0.03, 0.022);
      rod(ink, [0, -0.067, 0.308], [0.039 * sign, -0.053, 0.306], 0.011);
      if (id === 'moth') {
        orb(a, sign * 0.393, 0.074, -0.061, 0.174, 0.303, 0.083, -sign * 0.73);
        orb(c, sign * 0.448, 0.138, 0.006, 0.09, 0.134, 0.027, -sign * 0.73);
        orb(a, sign * 0.37, -0.118, -0.04, 0.176, 0.116, 0.07, sign * -0.5);
        rod(ink, [x, 0.217, 0.024], [x * 1.67, 0.436, 0.014], 0.017);
        orb(gold, x * 1.67, 0.438, 0.015, 0.048);
      } else if (id === 'bun') {
        orb(c, x, 0.311, 0, 0.1, 0.226, 0.089, -sign * 0.18);
        orb(a, x, 0.341, 0.044, 0.062, 0.152, 0.059, -sign * 0.18);
        orb(cream, sign * 0.31, -0.18, 0, 0.108);
      } else if (id === 'fox') {
        cone(c, x * 1.59, 0.307, 0, 0.126, 0.277, 0.132, -sign * 0.21);
        cone(a, x * 1.66, 0.31, 0.07, 0.072, 0.159, 0.089, -sign * 0.21);
        orb(c, x * 2.84, -0.198, -0.11, 0.118, 0.225, 0.106, -sign * 0.85);
        orb(a, x * 3.72, -0.102, -0.12, 0.095, 0.147, 0.089, -sign * 0.85);
      } else if (id === 'jelly') {
        for (let j = 0; j < 2; j++) {
          const u = (0.084 + j * 0.124) * sign;
          rod(a, [u, -0.191, 0], [u + sign * 0.04, -0.381 + j * 0.04, 0.024], 0.04);
          orb(c, u + 0.04 * sign, -0.371 + j * 0.04, 0.02, 0.061);
          orb(a, u, 0.168, 0.183, 0.044);
        }
      } else if (aquatic) {
        orb(c, sign * 0.437, 0.013, -0.134, 0.166, 0.083, 0.067, sign * 0.52);
        orb(a, sign * 0.36, -0.09, 0.02, 0.113, 0.057, 0.071, -sign * 0.56);
        if (id === 'whale') {
          rod(0x8feefd, [0, 0.238, 0], [x, 0.409, 0], 0.024);
          orb(0x9efaff, x * 1.31, 0.405, 0, 0.048);
        } else orb(cream, x, 0.195, 0.14, 0.083);
      }
    }
    if (crown) {
      log(gold, 0, 0.359, -0.014, 0.128, 0.093);
      for (let j = -1; j <= 1; j++) {
        cone(gold, 0.1 * j, 0.448, 0.026, 0.058, 0.136, 0.055, -j * 0.27);
        orb(cream, 0.113 * j, 0.51, 0.025, 0.028);
      }
      orb(0xff7044, 0, 0.372, 0.114, 0.038);
    }
    for (const s of [-1, 1]) {
      const x = 0.49 * s,
        y = 0.22 * s;
      orb(cream, x, y, 0.179, 0.029, 0.111, 0.026);
      orb(gold, x, y, 0.179, 0.077, 0.029, 0.027);
    }
  });
  friend.name = 'sky:' + id;
  friend.userData.crown = crown;
  return friend;
}
export function floatOver(deck, part, visitor) {
  if (!visitor) return;
  const friend = spirit(deck, part, visitor);
  return (t) => {
    friend.position.set(
      2.86 + 0.27 * Math.cos(t * 0.81),
      1.94 + 0.22 * Math.sin(t * 1.96),
      0.82 + 0.45 * Math.sin(t * 0.81),
    );
    friend.rotation.set(-0.19, 0.24 + 0.34 * Math.sin(t * 0.93), 0.095 * Math.sin(t * 2.13));
  };
}
