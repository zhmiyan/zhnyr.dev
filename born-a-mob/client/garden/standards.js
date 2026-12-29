import { Batch, circle } from './kit.js';

// Pole, elevation, width. The nearest two hang just above the rubble.
const mounts = [
  [-2.23, 2.38, -11.86, 1.04], [2.23, 2.38, -11.86, 1.04],
  [-11.74, 2.43, 0, 1.09], [11.74, 2.03, 0, 1.09],
  [-9.79, 0, 6.84, 0.99], [9.79, 0, 6.84, 0.99],
];

export function standards() {
  const poles = new Batch(), cloth = new Batch();
  const flex = [];
  for (const [x, y, z, w] of mounts) {
    const h = w * 1.94;
    poles.place(x, y, z, 0, () => {
      poles.loft(circle(7), [[0, 0.121, 0.121, 'brass'], [h + 0.12, 0.066, 0.066, 'gilt']]);
      poles.puff(0, h + 0.218, 0, 0.136, 0.222, 0.134, 'gilt', 1, 0, 4);
      poles.block(0, h - 0.05, 0, 1.29 * w, 0.104, 0.115, 'brass', 0.03);
      for (const s of [-1, 1]) poles.puff(s * 0.627 * w, h, 0, 0.085, 0.098, 0.085, 'gilt');
    });
    // Keep the top edge taut. The bottom hem is cut into two tails.
    const rows = 10, columns = 8;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j <= columns; j++) {
        const u = j / columns - 0.5;
        const tip = 0.27 * (1 - 2 * Math.abs(u)) * t ** 6;
        const emblem = Math.abs(j - 4) + Math.abs(i - 4);
        const gold = i === 9 || j === 0 || j === columns || emblem === 2;
        const key = gold ? 'gilt' : !emblem ? 'ivory' : 'silk';
        const k = cloth.point(x + w * u, y + h - w * (1.66 * t - tip), z + 0.105 + 0.25 * t,
          key, 0.83 + 0.14 * Math.sin(u * 14) + t * 0.16);
        flex.push(t);
        if (i && j) cloth.quad(k - columns - 2, k - 1, k, k - columns - 1);
      }
    }
  }
  const rest = new Float32Array(cloth.positions);
  function flutter(position, time) {
    for (let i = 0; i < flex.length; i++) {
      const k = i * 3;
      const phase = time * 2.85 + rest[k] * 3.69 - flex[i] * 3.1;
      position.array[k] = rest[k] + flex[i] * 0.09 * Math.sin(phase * 0.5);
      position.array[k + 2] = rest[k + 2] + flex[i] * (0.116 * Math.sin(phase) + 0.062 * Math.sin(phase * 1.8));
    }
    position.needsUpdate = true;
  }
  return { poles, cloth, flutter };
}
