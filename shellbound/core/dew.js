import { paths } from '../content/haven.js';
import { check, lookup } from './rules.js';
// Four bits: north, east, south, west. A valid spanning tree has no spare, leaking edges.
export const turn = (m) => ((m << 1) & 15) | (m >> 3);
const offsets = (n) => [-n, 1, n, -1];
export function channels(id) {
  const { runs, spin } = lookup(paths, id),
    size = Math.sqrt(spin.length),
    tiles = Array(spin.length).fill(0),
    source = runs[0][0];
  for (const run of runs) {
    for (let j = 1; j < run.length; j++) {
      const a = run[j - 1],
        b = run[j],
        d = offsets(size).indexOf(b - a);
      tiles[a] |= 1 << d;
      tiles[b] |= 1 << (d + 2) % 4;
    }
  }
  return { source, tiles, size };
}
export function startTiles(id) {
  return channels(id).tiles.map((m, i) => {
    for (let n = Number(paths[id].spin[i]); n > 0; n--) m = turn(m);
    return m;
  });
}
export function flow({ source, size }, tiles) {
  const wet = new Set([source]),
    steps = offsets(size);
  for (const i of wet) {
    for (let d = 0; d < 4; d++) {
      if (!(tiles[i] & (1 << d))) continue;
      const j = i + steps[d];
      if (j < 0 || j >= tiles.length || (d % 2 === 1 && Math.abs((j % size) - (i % size)) !== 1))
        continue;
      if (tiles[j] & (1 << (d + 2) % 4)) wet.add(j);
    }
  }
  return wet;
}
export const hint = (board, tiles) => board.tiles.findIndex((m, i) => m !== tiles[i]);
export function verifyWater(id, tiles) {
  const board = channels(id);
  check(
    Array.isArray(tiles) &&
      tiles.length === board.tiles.length &&
      tiles[board.source] === board.tiles[board.source] &&
      board.tiles.every((m, i) => {
        for (let j = 0; j < 4; j++, m = turn(m)) if (m === tiles[i]) return true;
        return false;
      }),
    'Keep each channel in its own square.',
  );
  check(flow(board, tiles).size === tiles.length, 'Connect every tile to the spring.');
}
