import { animals, cols, rows, refill } from '../content/reef.js';
import { check } from './rules.js';
const onBoard = (n) => Number.isInteger(n) && n >= 0 && n < cols * rows;
export function adjacent(from, to) {
  return (
    onBoard(from) &&
    onBoard(to) &&
    Math.abs((from % cols) - (to % cols)) +
      Math.abs(Math.floor(from / cols) - Math.floor(to / cols)) ===
      1
  );
}
export function swimmers(site, time) {
  return site.crew.map((id) => animals[id].trail[time % 4]);
}
export const countFish = (mask) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
// The sub arrives first. A creature crossing the bow on its next beat is also safe.
function advance(r, d, to) {
  const time = d.time + 1,
    used = d.used || to === r.vent,
    air = d.air - 1 + (used && !d.used ? refill : 0),
    relic = d.relic || to === r.chest;
  let caught = d.caught;
  for (let i = 0; i < r.crew.length; i++) {
    const path = animals[r.crew[i]].trail;
    if (path[time % 4] === to || path[d.time % 4] === to) caught |= 1 << i;
  }
  return { at: to, time, air, caught, used, relic, done: to === r.start && caught === 7 };
}
export function plot(site, path) {
  let d = {
    at: site.start,
    time: 0,
    air: site.air,
    caught: 0,
    used: false,
    relic: false,
    done: false,
  };
  for (const to of path) {
    check(
      d.air > 0 && !d.done && (d.at === to || adjacent(d.at, to)) && !site.rocks.includes(to),
      'Pick a clear neighboring space or wait.',
    );
    d = advance(site, d, to);
  }
  return d;
}
// BFS: when the phase and pickups agree, the first visit has at least as much air.
// Prefer bringing the keepsake home; if it no longer fits, offer a safe return instead.
export function sonar(site, d) {
  if (d.done) return [];
  const queue = [{ d, route: [] }],
    seen = new Set();
  let fallback = null;
  for (let i = 0; i < queue.length; i++) {
    const { d: s, route } = queue[i];
    if (!s.air) continue;
    const code =
      (((s.at * 4 + (s.time % 4)) * 8 + s.caught) * 2 + Number(s.used)) * 2 + Number(s.relic);
    if (seen.has(code)) continue;
    seen.add(code);
    for (const target of [s.at - 1, s.at + 1, s.at + cols, s.at - cols, s.at]) {
      if ((target !== s.at && !adjacent(s.at, target)) || site.rocks.includes(target)) continue;
      const next = advance(site, s, target);
      if (next.done) {
        if (next.relic) return [...route, target];
        fallback ??= [...route, target];
      } else if (next.air) queue.push({ d: next, route: [...route, target] });
    }
  }
  return fallback;
}
