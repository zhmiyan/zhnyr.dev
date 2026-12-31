import { bedrock, radiusAt, obstructed } from './starfall.js';
import { field } from '../content/garden.js';
import { bank, flooded, shore } from './pond.js';
import { refused } from './cottage.js';
import { lots } from '../content/workshop.js';
import { solids, fit, nearLot, street } from './street.js';
import { blocked } from './village.js';
import { buildings } from '../content/hearth.js';
import { distance } from '../core/harvest.js';

export const size = 24,
  speed = 5.2;
export const mill = { x: 5, z: -23, r: 2.55 };
export const key = (x, z) => `${Math.floor(x / size)}:${Math.floor(z / size)}`;
export const lane = (z) => 0.85 * Math.sin(z * 0.24) + Math.max(0, -z - 10) * 0.19;
const hill = (x, z) =>
  0.54 * Math.sin(x * 0.14 + z * 0.054) +
  0.52 * Math.cos(z * 0.175) -
  0.038 * z +
  (1 - Math.exp(-(x * x + z * z) / 1200)) *
    (1.6 * Math.sin(x * 0.081 - z * 0.039) + 1.08 * Math.cos(z * 0.13 + x * 0.11));

// Feather the mill square into the meadow. Floors and their approaches share an elevation.
export function height(x, z) {
  const natural = hill(x, z);
  if (radiusAt(x, z) < 1.33) return bedrock(x, z, natural);
  const edge = Math.max(Math.abs(x - field.x) - field.w / 2, Math.abs(z - field.z) - field.d / 2);
  if (edge < 2) {
    const t = Math.max(0, (edge - 0.38) / 1.62),
      flat = hill(field.x, field.z);
    return flat + (natural - flat) * t * t * (3 - 2 * t);
  }
  for (const l of lots) {
    const d = Math.max(Math.abs(x - l.x), Math.abs(z - l.z));
    if (d > 3.95) continue;
    const t = Math.min(1, Math.max(0, d - 2.95));
    return hill(l.x, l.z) + (natural - hill(l.x, l.z)) * t * t * (3 - 2 * t);
  }
  for (const b of buildings) {
    const d = Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2);
    if (d >= 3.5) continue;
    const t = Math.max(0, (d - 0.45) / 3.05);
    return hill(b.x, b.z) + (natural - hill(b.x, b.z)) * t * t * (3 - 2 * t);
  }
  return bank(x, z, natural);
}
// Separate streams for the authored trail, resource slots and decoration. Never seed by frame time.
export function random(i, j, salt = 0) {
  let state = (Math.imul(i + 21, 73856093) ^ Math.imul(j + 11, 19349663) ^ salt) >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function neighbors(pos, reach = 2) {
  const list = [],
    cx = Math.floor(pos.x / size),
    cz = Math.floor(pos.z / size);
  for (let i = cx - reach; i <= cx + reach; i++)
    for (let j = cz - reach; j <= cz + reach; j++) list.push(`${i}:${j}`);
  return list;
}

export function makeWorld(book) {
  const chunks = new Map(),
    sites = [],
    radius = book.region.radius;
  const kinds = book.wild;
  const numbers = Math.ceil(radius / size) + 3;
  for (let i = -numbers; i < numbers; i++)
    for (let j = -numbers; j < numbers; j++) {
      chunks.set(`${i}:${j}`, { i, j, trees: [], sites: [] });
    }
  function plant(id, kind, x, z) {
    const site = { id, kind, x, z };
    sites.push(site);
    chunks.get(key(x, z)).sites.push(site);
  }
  // Generate wild slots first: new authored sites cannot evict a saved plant or cascade into another chunk.
  function overlaps(x, z, kind, min) {
    for (const id of neighbors({ x, z }, 1)) {
      const bucket = chunks.get(id)?.[kind];
      if (bucket?.some((t) => Math.abs(x - t.x) < min && Math.hypot(x - t.x, z - t.z) < min))
        return true;
    }
    return false;
  }
  for (const { i, j } of chunks.values()) {
    const rand = random(i, j, 512);
    for (let n = 0; n < 5; n++) {
      const x = (i + rand()) * size,
        z = (j + rand()) * size,
        kind = kinds[Math.floor(rand() * kinds.length)];
      if (
        Math.hypot(x, z) > radius - 1 ||
        Math.hypot(x, z) < 15 ||
        Math.abs(x - lane(z)) < 2 ||
        distance({ x, z }, mill) < 5
      )
        continue;
      if (overlaps(x, z, 'sites', 3.8)) continue;
      plant(`wild:${i}:${j}:${n}`, kind, x, z);
    }
  }
  for (const row of book.trail) plant(...row);
  function tree(x, z, scale, tone) {
    const t = { x, z, scale, tone, r: scale * 0.24 };
    chunks.get(key(x, z)).trees.push(t);
  }
  tree(-6, -5, 1.22, 0.87);
  tree(7.8, -8, 1.1, 0.25);
  tree(-10, -14, 1.45, 0.48);
  tree(-5, 8, 1.3, 0.18);
  for (const { i, j } of chunks.values()) {
    const rand = random(i, j, 2984);
    for (let n = 0; n < 11; n++) {
      const x = (i + rand()) * size,
        z = (j + rand()) * size;
      if (Math.hypot(x, z) < 13 || distance({ x, z }, mill) < 7 || Math.abs(x - lane(z)) < 4)
        continue;
      if (overlaps(x, z, 'sites', 2) || overlaps(x, z, 'trees', 2.8)) continue;
      tree(x, z, 0.68 + rand() * 0.86, rand());
    }
  }
  // Clear only dressing, after seeding, so resources and every unrelated tree stay put.
  for (const chunk of chunks.values())
    chunk.trees = chunk.trees.filter(
      (t) =>
        // Keep the initial westbound view out of the pine canopy. Filter
        // after seeding to preserve other scenic and harvest positions.
        !(t.x <= 0 && t.x >= -14 && t.z > 5 && t.z < 10.7) &&
        // Keep the garden lens clear without rerolling any resource slots.
        !(Math.abs(t.x - field.x) < 5.5 && t.z > field.z && t.z < field.z + 10.5) &&
        distance(t, field) > 5.2 &&
        radiusAt(t.x, t.z) > 1.38 &&
        shore(t.x, t.z) > 2 &&
        !nearLot(t.x, t.z, 4.1) &&
        !street(t.x, t.z) &&
        !book.buildings.some(
          (b) => Math.abs(t.x - b.x) < b.w / 2 + 2.3 && Math.abs(t.z - b.z) < b.d / 2 + 2.6,
        ) &&
        !book.stations.some((s) => distance(t, s) < 2.4),
    );
  function around(pos, n = 1) {
    const area = neighbors(pos, n)
      .map((id) => chunks.get(id))
      .filter(Boolean);
    return { sites: area.flatMap((c) => c.sites), trees: area.flatMap((c) => c.trees) };
  }
  let houses = [],
    solid = [],
    signature;
  function applyPlots(plots = {}) {
    const key = book.workshop.lots
      .map((l) =>
        plots[l.id]?.tiles ? `${plots[l.id].rev}:${plots[l.id].mine}:${plots[l.id].key}` : '-',
      )
      .join('/');
    if (key === signature) return;
    houses = book.workshop.lots.filter((l) => plots[l.id]?.cottage).map((l) => [l, plots[l.id]]);
    solid = book.workshop.lots.flatMap((l) => solids(book, l, plots[l.id]));
    signature = key;
  }
  const obstructs = (x, z, pad) => solid.some((s) => fit(s, { x, z }, pad));
  function canStand(x, z, id) {
    if (flooded(x, z) || obstructed(x, z)) return false;
    if (houses.some(([l, r]) => refused(l, r, { x, z }, id))) return false;
    if (obstructs(x, z)) return false;
    if (blocked(x, z, book)) return false;
    if (!(Math.hypot(x, z) <= radius) || distance({ x, z }, mill) < mill.r + 0.27) return false;
    for (const id of neighbors({ x, z }, 1)) {
      for (const t of chunks.get(id).trees)
        if (Math.abs(x - t.x) < 1 && distance({ x, z }, t) < t.r + 0.29) return false;
    }
    return true;
  }
  function step(pos, axis, dt, id) {
    const d = (speed * dt) / Math.max(1, Math.hypot(axis.x, axis.z));
    const x = pos.x + axis.x * d,
      z = pos.z + axis.z * d;
    const nextX = canStand(x, pos.z, id) ? x : pos.x;
    return { x: nextX, z: canStand(nextX, z, id) ? z : pos.z };
  }
  function recover(pos, id) {
    if (canStand(pos.x, pos.z, id)) return pos;
    for (let r = 0.25; r <= 10; r += 0.25)
      for (let i = 0; i < 24; i++) {
        const x = pos.x + r * Math.sin((i * Math.PI) / 12),
          z = pos.z + r * Math.cos((i * Math.PI) / 12);
        if (canStand(x, z, id)) return { x, z };
      }
    return { ...book.region.spawn };
  }
  return {
    chunks,
    sites,
    forTraveler(id) {
      return {
        step: (pos, axis, dt) => step(pos, axis, dt, id),
        canStand: (x, z) => canStand(x, z, id),
      };
    },
    around,
    applyPlots,
    obstructs,
    step,
    canStand,
    recover,
    lookup: new Map(sites.map((s) => [s.id, s])),
  };
}
