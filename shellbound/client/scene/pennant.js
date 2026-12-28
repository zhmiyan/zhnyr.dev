import { tracks } from '../../content/derby.js';
const pole = 0x884630,
  cream = 0xfff0ba,
  gold = 0xffb633;
export function pennant(deck, part, id) {
  if (!id) return;
  const x = -2.81,
    z = -0.69,
    c = tracks[id].flag;
  // Extend one of the garland poles, clear of both the deck slots and the basket.
  part(deck, 'cups', ({ rod, orb, log }) => {
    rod(pole, [x, 1.92, z], [x, 2.94, z], 0.048);
    for (const y of [2.13, 2.76]) log(gold, x, y, z, 0.073, 0.094);
    orb(gold, x, 2.94, z, 0.117);
    orb(cream, x - 0.027, 2.975, z + 0.069, 0.048);
  });
  const flag = part(
    deck,
    'cups',
    ({ box, orb }) => {
      for (let j = 0; j < 14; j++) {
        const u = j / 14;
        const y = 0.05 * Math.sin(u * 7.9);
        box(j === 0 ? gold : c, -0.058 - j * 0.078, y, 0, 0.083, 0.56 - 0.492 * u, 0.064);
        box(cream, -0.058 - j * 0.078, y + 0.268 - u * 0.246, 0, 0.088, 0.037, 0.078);
      }
      for (const s of [-1, 1]) {
        orb(gold, -0.295, 0.037, s * 0.041, 0.134, 0.127, 0.022);
        box(cream, -0.295, 0.039, s * 0.067, 0.117, 0.117, 0.025, 0.785);
      }
    },
    x,
    2.443,
    z,
  );
  flag.name = 'gold-pennant';
  flag.userData.color = c;
  return (t) => {
    flag.rotation.y = 0.12 + 0.21 * Math.sin(t * 2.42);
    flag.rotation.z = 0.057 * Math.cos(t * 2.9);
  };
}
