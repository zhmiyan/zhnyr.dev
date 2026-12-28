import { check, lookup, spend } from './rules.js';
import { roofs, requests } from '../content/haven.js';
import { verifyWater } from './dew.js';
import { fields, babies, regions } from '../content/scouts.js';
const plain = (v) => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
export const lit = (p) => !!(p?.wet && p.roof && Object.keys(p.gifts).length === 3);
export const lights = (haven) => Object.values(haven).filter(lit).length;
function validPlot(h, place, p) {
  if (
    !Object.hasOwn(fields, place) ||
    !plain(p) ||
    Object.keys(p).length !== 3 ||
    typeof p.wet !== 'boolean' ||
    !plain(p.gifts)
  )
    return false;
  if (p.roof === null) return p.wet && Object.keys(p.gifts).length === 0;
  return (
    typeof p.roof === 'string' &&
    Object.hasOwn(roofs, p.roof) &&
    h.rescues.includes(place) &&
    Object.entries(p.gifts).every(
      ([id, who]) =>
        Object.hasOwn(babies, id) && babies[id].place === place && ['self', 'guest'].includes(who),
    )
  );
}
export function validHaven(h) {
  if (!plain(h.haven) || !Object.entries(h.haven).every(([k, p]) => validPlot(h, k, p)))
    return false;
  const total = lights(h.haven);
  return (
    Array.isArray(h.dyes) &&
    h.dyes.includes('rosewater') === total > 0 &&
    h.dyes.includes('firefly') === (total === regions.length)
  );
}
// Called only after the first irrigation or a new gift. Restyling cannot pay again.
function celebrate(h, p) {
  if (!lit(p)) return '';
  h.camp.biscuits++;
  const total = lights(h.haven),
    dye = total === 1 ? 'rosewater' : total === regions.length ? 'firefly' : null;
  if (dye) h.dyes.push(dye);
  return ' Cottage lit! +1 star biscuit for the keeper.' + (dye ? ' New shell dye!' : '');
}
function plot(h, place) {
  lookup(fields, place);
  return (h.haven[place] ??= { roof: null, wet: false, gifts: {} });
}
export const gardening = {
  irrigate(h, { place, tiles }) {
    const p = plot(h, place);
    check(!p.wet, 'This garden is already watered.');
    verifyWater(place, tiles);
    p.wet = true;
    h.bag.pearl++;
    return 'The water is flowing! +1 pearl.' + celebrate(h, p);
  },
  settle(h, { place, roof }) {
    const spec = lookup(roofs, roof);
    check(h.rescues.includes(place), 'Rescue that family in Roam first.');
    const p = plot(h, place);
    check(p.roof !== roof, 'That roof is already up.');
    const first = !p.roof;
    p.roof = roof;
    return first ? `Three new neighbors in a ${spec.name} cottage!` : `New ${spec.name} roof!`;
  },
};

export const helping = {
  wish(s, i, { id, bridge }) {
    const little = lookup(babies, id),
      item = lookup(requests, id).item;
    const guest = s.visiting[i];
    check(
      guest ? s.linked && s.bridgeId === bridge && s.homes[1 - i] : bridge === null,
      'Check which garden you’re visiting.',
    );
    const h = s.homes[guest ? 1 - i : i],
      p = h.haven[little.place];
    check(p?.roof, 'Build their cottage first.');
    check(!Object.hasOwn(p.gifts, id), 'That wish has already come true.');
    spend(s.homes[i], { [item]: 1 });
    p.gifts[id] = guest ? 'guest' : 'self';
    return `${little.name} got a gift!` + celebrate(h, p);
  },
};
