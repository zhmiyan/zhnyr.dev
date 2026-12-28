import { places } from '../content/world.js';
import { check } from './rules.js';
export const emptyCamp = () => ({ biscuits: 0, bakes: 0, bonds: {} });
const dict = (x) => !!x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const count = (n) => Number.isSafeInteger(n) && n >= 0;
export function validCamp({ camp, friends, day }) {
  if (
    !dict(camp) ||
    !count(camp.biscuits) ||
    !count(camp.bakes) ||
    !dict(camp.bonds) ||
    !Array.isArray(friends)
  )
    return false;
  return Object.entries(camp.bonds).every(
    ([key, b]) =>
      Object.hasOwn(places, key) &&
      friends.includes(key) &&
      dict(b) &&
      [1, 2, 3].includes(b.hearts) &&
      count(b.day) &&
      b.hearts <= b.day &&
      b.day <= day,
  );
}

export const hearts = (h, id = h.pet) => h.camp?.bonds[id]?.hearts ?? 0;
export const bonus = (h, id) => (h.pet === id ? 1 + Number(hearts(h, id) === 3) : 0);
export const campActions = {
  snack(h, { id, day }) {
    check(
      typeof id === 'string' && h.pet === id && h.friends.includes(id),
      'Call that friend first.',
    );
    const n = hearts(h);
    check(n < 3, 'Already best friends.');
    check(day === h.day && h.camp.bonds[id]?.day !== h.day, 'Take a trip before the next story.');
    check(h.camp.biscuits > 0, 'Bake a star biscuit first.');
    h.camp.biscuits--;
    h.camp.bonds[id] = { hearts: n + 1, day };
    return n === 2
      ? `Best friends with ${places[id].buddy}!`
      : `A new story from ${places[id].buddy}.`;
  },
};
