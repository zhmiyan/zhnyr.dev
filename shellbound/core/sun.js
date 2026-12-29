import { islands } from '../content/sky.js';
import { check, lookup } from './rules.js';
export const allLit = 511;
export function footprint(k, i) {
  const diag = lookup(islands, k).mask === 'diagonal';
  check(Number.isInteger(i) && i >= 0 && i < 9);
  const result = [];
  for (let n = 0; n < 9; n++) {
    const x = Math.abs((i % 3) - (n % 3)),
      y = Math.abs(Math.floor(i / 3) - Math.floor(n / 3));
    if (i === n || (diag ? x === 1 && y === 1 : x + y === 1)) result.push(n);
  }
  return result;
}
export function strike(k, v, i) {
  for (const n of footprint(k, i)) v ^= 1 << n;
  return v;
}
export const pattern = (k) => lookup(islands, k).switches.reduce((v, i) => strike(k, v, i), allLit);
// Every tile is its own undo. Search the tiny board backwards once per shape.
const paths = new Map();
function path(k, v) {
  const shape = lookup(islands, k).mask;
  if (!paths.has(shape)) {
    const queue = [allLit],
      back = new Map([[allLit, []]]);
    for (const b of queue)
      for (let slot = 0; slot < 9; slot++) {
        const n = strike(k, b, slot);
        if (back.has(n)) continue;
        back.set(n, [slot, ...back.get(b)]);
        queue.push(n);
      }
    paths.set(shape, back);
  }
  return paths.get(shape).get(v);
}
export const suggest = (k, v) => path(k, v)?.[0];
export const optimal = (k) => path(k, pattern(k)).length;
