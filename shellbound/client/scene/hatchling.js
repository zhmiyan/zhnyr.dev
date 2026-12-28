import { babies } from '../../content/scouts.js';
const ink = 0x3b2631,
  mint = 0x93e2b3,
  cream = 0xffefbb;
export function hatchling(parent, part, id) {
  const { shell } = babies[id];
  const little = part(parent, 'scoutbook', ({ orb, rod }) => {
    orb(cream, 0, 0.106, 0, 0.537, 0.121, 0.242);
    orb(mint, 0, 0.178, 0, 0.53, 0.133, 0.259);
    orb(shell, -0.131, 0.405, -0.025, 0.356, 0.354, 0.29);
    let prev;
    for (let j = 0; j < 26; j++) {
      const a = j * 0.356,
        r = 0.021 + j * 0.0106;
      const p = [
        -0.131 + r * Math.sin(a),
        0.405 + r * Math.cos(a),
        0.268 - 0.29 * (1 - Math.sqrt(1 - (r / 0.356) ** 2)),
      ];
      if (prev) rod(cream, prev, p, 0.023);
      prev = p;
    }
    orb(mint, 0.285, 0.39, 0.073, 0.259, 0.243, 0.237);
    for (const s of [-1, 1]) {
      const x = 0.295 + s * 0.154;
      rod(mint, [0.293 + s * 0.1, 0.46, 0.119], [x, 0.711, 0.118], 0.046);
      orb(mint, x, 0.711, 0.119, 0.104);
      orb(ink, x, 0.713, 0.191, 0.064, 0.075, 0.058);
      orb(0xffffff, x - 0.018, 0.738, 0.243, 0.021);
      orb(0xff8c87, 0.289 + s * 0.135, 0.401, 0.276, 0.049, 0.027, 0.023);
      rod(ink, [0.294, 0.351, 0.306], [0.294 + s * 0.051, 0.379, 0.301], 0.012);
    }
  });
  little.name = 'hatchling:' + id;
  little.userData.tint = shell;
  return little;
}
// Give the little one its own seat, independent of the six occupied building spots.
export function passenger(deck, part, id) {
  if (!id) return;
  const seat = part(
    deck,
    'scoutbook',
    ({ rod, box, log }) => {
      for (const s of [-1, 1]) {
        rod(0x74442d, [s * 0.38, 0.67, -0.355], [s * 0.38, 0.031, 0.075], 0.033);
        box(0xffca72, s * 0.376, 0.064, 0.079, 0.073, 0.16, 0.365);
      }
      log(0xae5d2c, 0, -0.019, 0, 0.495, 0.224, 0.324);
      log(0xffb64e, 0, 0.08, 0, 0.516, 0.065, 0.343);
      log(0x9b4427, 0, 0.115, 0, 0.43, 0.018, 0.285);
    },
    1.04,
    -0.72,
    2.055,
  );
  const little = hatchling(seat, part, id);
  little.scale.setScalar(0.87);
  little.position.y = 0.105;
  return (t) => {
    little.rotation.z = 0.046 * Math.cos(t * 2);
    little.rotation.y = 0.19 + 0.18 * Math.sin(t * 1.4);
  };
}
