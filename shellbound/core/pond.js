import { side } from '../content/moon.js';
import { check } from './rules.js';
export const directions = ['N', 'E', 'S', 'W'];
export const limit = 64;
const shifts = [-side, 1, side, -1];
export const castOff = (lake) => ({ at: lake.dock, stars: 0, done: false, trail: [] });
function adjacent(at, d) {
  const k = at + shifts[d];
  if (k < 0 || k >= side * side || Math.abs((at % side) - (k % side)) > 1) return null;
  return k;
}
// A move is one push. Keep individual squares for the wake; scoring counts pushes only.
export function glide(lake, boat, dir) {
  let d = directions.indexOf(dir),
    { at, stars } = boat;
  if (d < 0 || boat.done) return null;
  const trail = [];
  for (;;) {
    const k = adjacent(at, d);
    if (k === null || lake.cells[k] === '#') break;
    at = k;
    trail.push(at);
    const tile = lake.cells[at];
    if (tile === '*') stars |= 1 << lake.stars.indexOf(at);
    if (tile === '+' || tile === 'D') break;
    if (tile === '@') {
      at = lake.gates.find((g) => g !== at);
      trail.push(at);
      break;
    }
    const turn = '^>v<'.indexOf(tile);
    if (turn >= 0) {
      // A deterministic current hit twice would spin for ever.
      if (trail.indexOf(at) !== trail.length - 1) return null;
      d = turn;
    }
  }
  if (!trail.length || (at === boat.at && stars === boat.stars)) return null;
  return { at, stars, trail, done: at === lake.dock && stars === 7 };
}
export function sail(lake, tape) {
  check(typeof tape === 'string' && tape.length <= limit);
  let b = castOff(lake);
  for (const dir of tape) {
    b = glide(lake, b, dir);
    check(b, 'The boat cannot drift that way.');
  }
  return b;
}
// All pushes cost one, so the first path to the lantern is optimal.
export function guide(lake, start) {
  const queue = [[start, '']],
    seen = new Set();
  for (const [b, path] of queue) {
    if (b.done) return path;
    const key = b.at * 8 + b.stars;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const dir of directions) {
      const next = glide(lake, b, dir);
      if (next) queue.push([next, path + dir]);
    }
  }
  return null;
}
