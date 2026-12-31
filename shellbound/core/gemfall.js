import { check } from './rules.js';
export const side = 6,
  size = side * side;
const count = (tiles) => tiles.split('*').length - 1;
export function begin(tiles) {
  return {
    tiles,
    ids: Array.from({ length: size }, (_, i) => i),
    left: count(tiles),
    moves: 0,
    bursts: 0,
  };
}
const gem = (t) => t && t !== '.' && t !== '*';
export function group(tiles, slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= size || !gem(tiles[slot])) return [];
  const color = tiles[slot].toLowerCase(),
    cells = new Set([slot]);
  for (const i of cells) {
    for (const j of [i - side, i + side, i - 1, i + 1]) {
      if (Math.abs((i % side) - (j % side)) > 1 || tiles[j]?.toLowerCase() !== color) continue;
      cells.add(j);
    }
  }
  return cells.size >= 2 ? [...cells].sort((a, b) => a - b) : [];
}
export function choices(tiles) {
  const seen = new Set(),
    anchors = [];
  for (let i = 0; i < size; i++) {
    if (seen.has(i)) continue;
    const cluster = group(tiles, i);
    if (cluster.length) {
      anchors.push(i);
      for (const j of cluster) seen.add(j);
    }
  }
  return anchors;
}
// All picks see the same rock face. Pulses can trigger buried stars before anything drops.
export function blast(tiles, hits) {
  check(Array.isArray(hits) && hits.length >= 1 && hits.length <= 2);
  const gone = new Set(),
    anchors = new Set();
  let bursts = 0;
  for (const k of hits) {
    const chain = group(tiles, k);
    check(chain.length, 'Choose at least two touching crystals.');
    anchors.add(chain[0]);
    for (const i of chain) gone.add(i);
  }
  for (const i of gone) {
    if (tiles[i] === tiles[i].toLowerCase()) continue;
    bursts++;
    for (let j = 0; j < size; j++)
      if (gem(tiles[j]) && (i % side === j % side || Math.floor(i / side) === Math.floor(j / side)))
        gone.add(j);
  }
  return { gone, bursts, cost: anchors.size };
}
export function crack(s, hits) {
  check(s.left, 'Your moths are already free.');
  const { gone, bursts, cost } = blast(s.tiles, hits);
  const cells = Array(size).fill('.'),
    ids = Array(size).fill(null);
  let left = 0;
  for (let col = 0; col < side; col++) {
    const floor = size - side + col;
    let into = floor;
    for (let j = floor; j >= 0; j -= side) {
      const c = s.tiles[j];
      if (c === '.' || gone.has(j)) continue;
      if (c === '*') {
        if (into === floor) continue;
        left++;
      }
      cells[into] = c;
      ids[into] = s.ids[j];
      into -= side;
    }
  }
  return { tiles: cells.join(''), ids, left, moves: s.moves + cost, bursts: s.bursts + bursts };
}
export const dig = (board, tape) => tape.reduce(crack, begin(board));
// Local hint only. Search the current board, not a fixed playback of the opening.
export function advice(state, limit = 3600) {
  if (!state.left) return [];
  const queue = [[state, []]],
    seen = new Set([state.tiles]);
  for (let i = 0; i < queue.length && i < limit; i++) {
    const [s, path] = queue[i];
    for (const pick of choices(s.tiles)) {
      const next = crack(s, [pick]);
      if (!next.left) return [...path, pick];
      if (!seen.has(next.tiles)) {
        seen.add(next.tiles);
        queue.push([next, [...path, pick]]);
      }
    }
  }
  return null;
}
