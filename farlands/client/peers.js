// Play remote samples a little behind the server clock. No extrapolation through solids.
export function peers() {
  const paths = new Map();
  let shift,
    latest,
    previous,
    cursor = -Infinity;
  function push({ others, now }, received) {
    if (latest !== undefined && now < latest) return;
    const gap = latest === undefined || now - latest > 600 || received - previous > 900;
    const offset = now - received;
    if (gap) {
      paths.clear();
      shift = offset;
      cursor = -Infinity;
    } else shift += Math.max(-4, Math.min(4, (offset - shift) * 0.18));
    latest = now;
    previous = received;
    const present = new Set();
    for (const player of others) {
      const id = player.number;
      present.add(id);
      const path = paths.get(id) || [];
      if (path.at(-1)?.now === now) path.pop();
      path.push({ now, player });
      if (path.length > 10) path.shift();
      paths.set(id, path);
    }
    for (const id of paths.keys()) if (!present.has(id)) paths.delete(id);
  }
  function sample(time) {
    if (latest === undefined) return [];
    cursor = Math.max(cursor, Math.min(latest, time + shift - 130));
    const result = [];
    for (const path of paths.values()) {
      while (path.length > 1 && path[1].now <= cursor) path.shift();
      const [a, b] = path,
        p = a.player;
      if (!b || cursor <= a.now) {
        result.push(time - previous > 250 ? { ...p, moving: false } : p);
        continue;
      }
      const q = b.player,
        t = (cursor - a.now) / (b.now - a.now),
        delta = q.angle - p.angle;
      const mix = (x, y) => x + (y - x) * t;
      const pos = { x: mix(p.pos.x, q.pos.x), z: mix(p.pos.z, q.pos.z) };
      result.push({
        ...p,
        pos,
        moving: p.pos.x !== q.pos.x || p.pos.z !== q.pos.z,
        angle: p.angle + t * Math.atan2(Math.sin(delta), Math.cos(delta)),
      });
    }
    return result;
  }
  return { push, sample };
}
