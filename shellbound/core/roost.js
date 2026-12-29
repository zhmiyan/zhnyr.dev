import { postRun } from '../content/lost.js';
import { islands, ports, rings, wings } from '../content/sky.js';
import { check, lookup, spend } from './rules.js';
import { optimal } from './sun.js';
export const emptyAir = () => ({
  rings: [],
  letters: [],
  lit: {},
  dragon: null,
  wing: 'dawn',
  gifts: {},
  dock: 'spire',
});
export const countLit = (a) => ports.filter((k) => a.lit[k]).length;
export const bonds = (a) => Object.values(a.gifts).reduce((sum, v) => sum + v, 0);
export const readyPort = (a, k) =>
  k === 'spire'
    ? countLit(a) === ports.length
    : rings.every((r, i) => r.key !== k || a.rings.includes(i));
export const ownsWing = (a, id) =>
  wings[id].mail
    ? a.letters.length === postRun.length
    : wings[id].final
      ? !!a.lit.spire
      : countLit(a) >= wings[id].need;
export const costume = (a) => ({
  wing: a.wing,
  dragon: a.dragon,
  rank: a.gifts[a.dragon] ?? 0,
  awake: !!a.lit.spire,
});
const plain = (o) => o && typeof o === 'object' && Object.getPrototypeOf(o) === Object.prototype;
export function validAir(h) {
  const a = h.air;
  if (
    !plain(a) ||
    Object.keys(a).length !== 7 ||
    !Array.isArray(a.letters) ||
    !a.letters.every((k) => postRun.includes(k)) ||
    new Set(a.letters).size !== a.letters.length ||
    !plain(a.lit) ||
    !plain(a.gifts) ||
    !Array.isArray(a.rings) ||
    !Array.isArray(h.dyes) ||
    !Array.isArray(h.hats)
  )
    return false;
  if (
    a.rings.some((i) => !Number.isInteger(i) || !rings[i]) ||
    new Set(a.rings).size !== a.rings.length
  )
    return false;
  for (const [k, n] of Object.entries(a.lit))
    if (
      !Object.hasOwn(islands, k) ||
      !readyPort(a, k) ||
      !Number.isInteger(n) ||
      n < optimal(k) ||
      n > 99
    )
      return false;
  for (const [k, n] of Object.entries(a.gifts))
    if (
      !ports.includes(k) ||
      !a.lit[k] ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > islands[k].care.length
    )
      return false;
  return (
    (a.dragon === null || (ports.includes(a.dragon) && !!a.lit[a.dragon])) &&
    typeof a.wing === 'string' &&
    Object.hasOwn(wings, a.wing) &&
    ownsWing(a, a.wing) &&
    (a.dock === 'spire' || (ports.includes(a.dock) && !!a.lit[a.dock])) &&
    h.hats.includes('aviator') === countLit(a) >= 3 &&
    h.dyes.includes('horizon') === !!a.lit.spire &&
    h.dyes.includes('opalwing') ===
      (bonds(a) === ports.reduce((sum, k) => sum + islands[k].care.length, 0))
  );
}

export const roost = {
  plumes(h, { id }) {
    const f = lookup(wings, id);
    check(ownsWing(h.air, id), 'Light more beacons first.');
    h.air.wing = id;
    return `${f.name} wings equipped!`;
  },
  dragon(h, { id }) {
    check(id === null || (ports.includes(id) && h.air.lit[id]), 'Meet that dragon first.');
    h.air.dragon = id;
    return id ? `${islands[id].dragon} is flying with you.` : 'Your dragon is napping.';
  },
  tendDragon(h, { id, stage }) {
    const a = h.air;
    check(
      ports.includes(id) && a.lit[id] && (a.gifts[id] ?? 0) === stage,
      'Check your dragon’s next wish.',
    );
    const next = islands[id].care[stage];
    check(next, 'Bond complete.');
    spend(h, { [next[0]]: 1 });
    a.gifts[id] = stage + 1;
    h.camp.biscuits++;
    if (ports.every((k) => a.gifts[k] === islands[k].care.length)) h.dyes.push('opalwing');
    return `${islands[id].dragon} · ${next[1]}! +1 star biscuit`;
  },
};
export function awaken(h, key, n) {
  const a = h.air,
    old = a.lit[key],
    first = !old,
    par = optimal(key),
    final = key === 'spire';
  const pearl = first ? (final ? 5 : 2) : 0,
    silk = Number(n === par && old !== par);
  h.bag.pearl += pearl;
  h.bag.silk += silk;
  a.lit[key] = Math.min(old ?? 100, n);
  a.dock = key;
  const gifts = [];
  if (first) {
    if (final) {
      h.dyes.push('horizon');
      gifts.push('Whalesong wings', 'First horizon dye');
    } else {
      const count = countLit(a);
      if (count === 1) a.dragon = key;
      if (count === 3) {
        h.hats.push('aviator');
        gifts.push('Cloud pilot hat');
      }
      for (const w of Object.values(wings)) if (w.need === count) gifts.push(`${w.name} wings`);
    }
  }
  return { key, first, pearl, silk, gifts, n, improved: n < (old ?? 100) };
}
