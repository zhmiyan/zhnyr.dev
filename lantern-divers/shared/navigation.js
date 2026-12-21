import { dist, lineOpen, RADIUS } from "./world.js";

// The planks are above swimming height, but the third-person camera can hit them.
export const deck = [
  { at: [0, 0.23, 7.8], size: [6.4, 0.2, 1.22] },
  ...[-1, 1].map((side) => ({
    at: [side * 3.15, 0.21, 4.7],
    size: [1.32, 0.24, 5.9],
  })),
  ...[
    [-6.3, 3, 3.7],
    [6.2, 0.5, 3.1],
    [-5, -2, 2.6],
    [7.4, 5, 2.6],
  ].map(([x, z, w]) => ({ at: [x, 1.7, z], size: [w + 1.3, 3.4, 3.8] })),
];
export function cameraTip(solids, from, to) {
  const free = (t) => lineOpen({ solids }, from, t, 0.16);
  if (free(to)) return to;
  let lo = 0,
    hi = 1,
    tip = from;
  for (let j = 0; j < 9; j++) {
    const mid = (lo + hi) * 0.5,
      p = from.map((n, i) => n + (to[i] - n) * mid);
    if (free(p)) {
      lo = mid;
      tip = p;
    } else hi = mid;
  }
  return tip;
}
export function needsWorkshop(d, s) {
  const request = d.requests.find((q) => q.id === (s.quest || s.next));
  return !!request && s.carrier === null && s.beam < request.lens;
}
// Few static turning points: in front of each doorway at swimming depth and
// above its lip, plus the open water flanking the structures and pilings.
const routes = new WeakMap();
const pass = (d, a, b) => lineOpen(d, a, b, RADIUS - 0.009); // snapshots round to cm
function turns(d) {
  if (!routes.has(d)) {
    const nodes = [d.dock, ...d.pockets.map((a) => a.at)];
    for (const q of d.requests)
      if (q.entry) {
        nodes.push(q.entry, [q.entry[0], -4, q.entry[2]]);
      }
    for (const box of d.solids) {
      if (!["hull", "rock", "pile"].includes(box.kind)) continue;
      const [x, y, z] = box.at,
        [w, h, l] = box.size;
      if (box.kind === "rock" && h > 2) continue;
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          for (const level of box.kind === "pile"
            ? [-3]
            : [y + h / 2 + 1, y - h / 2 - 1, -20])
            nodes.push([x + sx * (w / 2 + 1), level, z + sz * (l / 2 + 1)]);
        }
    }
    const edges = nodes.map((a) =>
      nodes.map((b) => (pass(d, a, b) ? dist(a, b) : Infinity)),
    );
    routes.set(d, { nodes, edges });
  }
  return routes.get(d);
}
// Only search when the straight course would put the diver into a solid.
// Search backwards so the first visible vertex gives us the steering target.
export function routeTo(d, pos, goal) {
  if (pass(d, pos, goal.at)) return goal;
  const { nodes, edges } = turns(d),
    done = new Set();
  const cost = nodes.map((n) =>
    pass(d, n, goal.at) ? dist(n, goal.at) : Infinity,
  );
  let best = Infinity,
    via;
  while (done.size < nodes.length) {
    let k = -1,
      low = Infinity;
    for (let i = 0; i < nodes.length; i++)
      if (!done.has(i) && cost[i] < low) {
        low = cost[i];
        k = i;
      }
    if (k < 0 || low >= best) break;
    done.add(k);
    const length = dist(pos, nodes[k]);
    if (length > 0.08 && low + length < best && pass(d, pos, nodes[k])) {
      best = low + length;
      via = nodes[k];
    }
    for (let j = 0; j < nodes.length; j++)
      cost[j] = Math.min(cost[j], low + edges[k][j]);
  }
  return via ? { at: via, label: "Clear passage", via: true } : goal;
}
export function bearingTarget(d, s) {
  if (s?.phase !== "dive") return null;
  const p = s.crew.find((a) => a.slot === s.you).pos,
    q = d.requests.find((q) => q.id === s.quest);
  const home = {
    at: d.dock,
    label: needsWorkshop(d, s) ? "Lantern workshop" : "Golden mooring",
  };
  if (!q || needsWorkshop(d, s)) return routeTo(d, p, home);
  if (s.carrier !== null && s.carrier !== s.you) {
    const buddy = s.crew.find((a) => a.slot === s.carrier);
    return buddy
      ? routeTo(d, p, {
          at: buddy.pos,
          label: `Carrier · Diver ${s.carrier + 1}`,
        })
      : home;
  }
  const returning = s.carrier === s.you;
  if (q.entry && dist(p, q.entry) > 1.15) {
    const outside = p[2] > q.entry[2] - 0.55 && p[1] > q.entry[1] + 1.2;
    const inside =
      p[2] < q.entry[2] - 0.65 &&
      Math.abs(p[0] - q.at[0]) < 2.6 &&
      p[1] < q.at[1] + 2;
    if (returning ? inside : outside)
      return routeTo(d, p, {
        at: q.entry,
        label: returning ? "Swim out" : "Dive to entrance",
        via: true,
      });
  }
  return routeTo(d, p, returning ? home : { at: q.at, label: q.item });
}

// Move only the presentation of a nearby, unobstructed keepsake out of the
// swimmer's silhouette. The fixed point still decides reach on both ends.
export function inspectAt(d, pos, at, right) {
  const k = Math.min(1, Math.max(0, (1.8 - dist(pos, at)) / 0.95));
  if (!k || !lineOpen(d, pos, at)) return at;
  const show = at.map(
    (v, i) => v + k * (pos[i] - v + right[i] * 1.12 + (i === 1 ? 0.21 : 0)),
  );
  return lineOpen(d, pos, show, 0.32) && lineOpen(d, at, show, 0.32)
    ? show
    : at;
}
