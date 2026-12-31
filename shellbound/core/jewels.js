import { caves, families } from '../content/grotto.js';
import { check } from './rules.js';
export const emptyGem = () => ({ records: {}, moth: null, jewels: [] });
const entries = Object.entries;
export const stars = (g) => entries(g.records).filter(([k, n]) => n <= caves[k].par).length;
export const progress = (g, id) =>
  entries(g.records).filter(([k]) => caves[k].family === id).length;
const earned = (g, id) =>
  typeof id === 'string' && Object.hasOwn(families, id) && progress(g, id) > 0;
const validChain = (g, j) =>
  Array.isArray(j) && (j.length === 0 || (j.length === 3 && j.every((k) => earned(g, k))));
const object = (o) => o && Object.getPrototypeOf(o) === Object.prototype;
const total = Object.keys(caves).length;
export function validGem(h) {
  const g = h.gem;
  return (
    object(g) &&
    Object.keys(g).length === 3 &&
    object(g.records) &&
    entries(g.records).every(
      ([k, n]) =>
        Object.hasOwn(caves, k) &&
        Number.isSafeInteger(n) &&
        n > 0 &&
        n <= Math.floor(caves[k].tiles.replaceAll('*', '').length / 2),
    ) &&
    (g.moth === null || earned(g, g.moth)) &&
    validChain(g, g.jewels) &&
    Array.isArray(h.dyes) &&
    h.dyes.includes('geode') === (entries(g.records).length === total) &&
    h.dyes.includes('opaline') === (stars(g) === total)
  );
}

export const ornaments = (h) => {
  const g = h.gem;
  if (!g) return h.glow ?? { moth: null, spotted: false, jewels: [] };
  return { moth: g.moth, spotted: !!g.moth && progress(g, g.moth) === 2, jewels: g.jewels };
};
export function rescue(h, key, moves) {
  const c = caves[key],
    g = h.gem,
    prior = g.records[key],
    pearl = Number(!prior),
    opal = Number(moves <= c.par && (!prior || prior > c.par));
  if (!entries(g.records).length) g.moth = c.family;
  g.records[key] = Math.min(moves, prior ?? Infinity);
  h.bag.pearl += pearl;
  h.bag.opal += opal;
  if (pearl && entries(g.records).length === total) h.dyes.push('geode');
  if (opal && stars(g) === total) h.dyes.push('opaline');
  return { pearl, opal, moves, best: g.records[key] };
}
export const jeweling = {
  glimmer(h, { id }) {
    check(id === null || earned(h.gem, id), 'Bring this moth home first.');
    h.gem.moth = id;
    return id ? `${families[id].name} is following Puddle.` : 'Your moth is resting.';
  },
  setStones(h, { jewels }) {
    check(validChain(h.gem, jewels), 'Choose three unlocked stones.');
    h.gem.jewels = [...jewels];
    return jewels.length ? 'Jewels set on Puddle’s shell!' : 'The chain is tucked away.';
  },
};
