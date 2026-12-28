import { neighbors, key, size } from '../world/terrain.js';

// Keep a warm strip for backtracking. A seam or a correction must not rebuild a whole row at once.
export function streamCache(build, show, release) {
  const loaded = new Map();
  let focus,
    anchor,
    missing = [];
  function visit(pos) {
    const center = key(pos.x, pos.z);
    if (focus !== center || Math.hypot(pos.x - anchor.x, pos.z - anchor.z) > 3) {
      focus = center;
      anchor = { ...pos };
      // Measure the nearest edge, not just the tile index. At a boundary both sides
      // stay warm; the coarse terrain underneath covers the fogged horizon.
      const edge = (id) => {
        const [i, j] = id.split(':').map(Number);
        const gap = (cell, x) => Math.max(0, cell * size - x, x - (cell + 1) * size);
        return Math.hypot(gap(i, pos.x), gap(j, pos.z));
      };
      const wanted = new Set(neighbors(pos, 2).filter((id) => edge(id) < 44));
      for (const [id, entry] of loaded) show(entry, wanted.has(id));
      const rank = (id) => {
        if (id === focus) return -1;
        const [i, j] = id.split(':').map(Number);
        return Math.hypot((i + 0.5) * size - pos.x, (j + 0.5) * size - pos.z);
      };
      missing = [...wanted].filter((id) => !loaded.has(id)).sort((a, b) => rank(a) - rank(b));
      // Move active entries to the back so only dormant chunks are reclaimed.
      for (const id of wanted)
        if (loaded.has(id)) {
          const value = loaded.get(id);
          loaded.delete(id);
          loaded.set(id, value);
        }
    }
    if (!missing.length) return;
    const id = missing.shift();
    if (loaded.size >= 28) {
      const oldest = loaded.keys().next().value;
      release(loaded.get(oldest));
      loaded.delete(oldest);
    }
    const value = build(id);
    loaded.set(id, value);
    show(value, true);
  }
  return { visit, count: () => loaded.size };
}
