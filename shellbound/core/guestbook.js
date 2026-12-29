import { awnings, menu, tickets } from '../content/cafe.js';
export const newCafe = () => ({ book: {}, awning: 'poppy' });
export const stamps = (h) => Object.keys(h.cafe.book).length;
export const stars = (h) => tickets.filter((k) => h.cafe.book[k] === 2).length;
export function regular(h, crop) {
  const orders = tickets.filter((k) => menu[k].crop === crop);
  return orders.length > 0 && orders.every((k) => h.cafe.book[k]);
}
const plain = (v) => v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
export function validCafe(h) {
  const c = h.cafe;
  return (
    plain(c) &&
    Object.keys(c).length === 2 &&
    plain(c.book) &&
    Object.entries(c.book).every(([k, n]) => Object.hasOwn(menu, k) && (n === 1 || n === 2)) &&
    typeof c.awning === 'string' &&
    Object.hasOwn(awnings, c.awning) &&
    stamps(h) >= awnings[c.awning].need &&
    Array.isArray(h.hats) &&
    h.hats.includes('chef') === stamps(h) >= 3 &&
    Array.isArray(h.dyes) &&
    h.dyes.includes('honeybell') === (stamps(h) === tickets.length) &&
    h.dyes.includes('truffle') === (stars(h) === tickets.length)
  );
}

export function stamp(h, id, firstTry) {
  const book = h.cafe.book,
    was = book[id] ?? 0;
  const pearl = was ? 0 : 1 + Number(h.built.includes('tent'));
  const biscuit = Number(firstTry && was !== 2);
  book[id] = Math.max(was, firstTry ? 2 : 1);
  h.bag.pearl += pearl;
  h.camp.biscuits += biscuit;
  const gifts = [];
  if (!was) {
    const count = stamps(h);
    if (count === 3) {
      h.hats.push('chef');
      gifts.push('Honeybell toque');
    }
    for (const a of Object.values(awnings)) if (a.need === count) gifts.push(`${a.name} awning`);
    if (count === tickets.length) {
      h.dyes.push('honeybell');
      gifts.push('Honeybell cream');
    }
    if (regular(h, menu[id].crop)) gifts.push('Regular: +1 per harvest');
  }
  if (biscuit && stars(h) === tickets.length) {
    h.dyes.push('truffle');
    gifts.push('Berry truffle');
  }
  return { pearl, biscuit, firstTry, gifts };
}
