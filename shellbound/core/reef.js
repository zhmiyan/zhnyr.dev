import { reefs, animals, waters, hulls, capacity, refill } from '../content/reef.js';
import { check, lookup } from './rules.js';
export const emptyReef = () => ({ logs: {}, school: [], water: 'sun', hull: 'honey' });
export const rescues = (r) => Object.keys(r.logs).flatMap((k) => reefs[k].crew);
export const relics = (r) => Object.values(r.logs).filter((t) => t.relic).length;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const plain = (o) => o && Object.getPrototypeOf(o) === Object.prototype;
export function validReef(h) {
  const r = h.reef,
    total = Object.keys(reefs).length;
  return (
    plain(r) &&
    Object.keys(r).length === 4 &&
    plain(r.logs) &&
    Object.entries(r.logs).every(
      ([k, v]) =>
        own(reefs, k) &&
        plain(v) &&
        Object.keys(v).length === 2 &&
        typeof v.relic === 'boolean' &&
        Number.isInteger(v.best) &&
        v.best > 0 &&
        v.best <= reefs[k].air + refill,
    ) &&
    Array.isArray(r.school) &&
    r.school.length <= capacity &&
    new Set(r.school).size === r.school.length &&
    r.school.every((k) => rescues(r).includes(k)) &&
    own(waters, r.water) &&
    waters[r.water].need <= Object.keys(r.logs).length &&
    own(hulls, r.hull) &&
    hulls[r.hull].need <= relics(r) &&
    Array.isArray(h.dyes) &&
    h.dyes.includes('reef') === (Object.keys(r.logs).length === total) &&
    h.dyes.includes('abyss') === (relics(r) === total)
  );
}

export function land(h, key, d) {
  const r = h.reef,
    old = r.logs[key],
    first = !old,
    pearl = Number(first),
    silk = Number(d.relic && !old?.relic),
    best = first || d.time < old.best;
  r.logs[key] = { best: best ? d.time : old.best, relic: d.relic || old?.relic };
  if (first) for (const k of reefs[key].crew) if (r.school.length < capacity) r.school.push(k);
  h.bag.pearl += pearl;
  h.bag.silk += silk;
  const total = Object.keys(reefs).length;
  if (first && Object.keys(r.logs).length === total) h.dyes.push('reef');
  if (silk && relics(r) === total) h.dyes.push('abyss');
  return { pearl, silk, best };
}
export const aquarist = {
  tankMate(h, { id }) {
    const r = h.reef;
    lookup(animals, id);
    check(rescues(r).includes(id), 'Rescue this friend first.');
    if (r.school.includes(id)) r.school = r.school.filter((k) => k !== id);
    else {
      check(r.school.length < capacity, 'Rest one swimmer first.');
      r.school.push(id);
    }
  },
  spotlight(h, { id }) {
    const r = h.reef;
    check(r.school.includes(id), 'Choose an active swimmer.');
    r.school = [id, ...r.school.filter((k) => k !== id)];
  },
  subPaint(h, { id }) {
    check(lookup(hulls, id).need <= relics(h.reef), 'Find more relics.');
    h.reef.hull = id;
  },
  aquascape(h, { id }) {
    check(lookup(waters, id).need <= Object.keys(h.reef.logs).length, 'Complete more dives.');
    h.reef.water = id;
  },
};
